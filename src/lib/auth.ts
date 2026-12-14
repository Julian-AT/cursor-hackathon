import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { admin, magicLink } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import { type Inviter, inviteEmail, magicLinkEmail, sendEmail } from "@/lib/email";
import { ac, effectiveRoles, isStaff, roles } from "@/lib/roles";

/** Users who are admins regardless of their stored role; bootstraps the first admin on an existing account. */
export const ADMIN_USER_IDS = (process.env.ADMIN_USER_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

function parseInviter(value: unknown): Inviter | null {
  if (!value || typeof value !== "object") return null;
  const { name, email, image } = value as Record<string, unknown>;
  if (typeof name !== "string" || typeof email !== "string") return null;
  return { name, email, image: typeof image === "string" ? image : null };
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  // Limits are per client IP, and everyone on the venue Wi-Fi shares one. The in-memory window only resets after
  // a quiet gap, so a steady stream of sign-ins never drains it: starting GitHub OAuth and its callback (useless
  // without GitHub's consent) aren't limited at all; magic links are sized for ~40 staff retrying.
  rateLimit: {
    window: 10,
    max: 1000,
    customRules: {
      "/sign-in/social": false,
      "/callback/*": false,
      "/sign-in/magic-link": { window: 60, max: 100 },
      "/magic-link/verify": { window: 60, max: 200 },
    },
  },
  // The dashboard changes users only through its own server actions, which audit and check invariants; Better
  // Auth's HTTP admin endpoints would bypass that, and adminUserIds bypass role checks. `auth.api` calls still work.
  disabledPaths: [
    "/admin/set-role",
    "/admin/create-user",
    "/admin/update-user",
    "/admin/remove-user",
    "/admin/set-user-password",
    "/admin/impersonate-user",
    "/admin/stop-impersonating",
    "/admin/ban-user",
    "/admin/unban-user",
    "/admin/list-users",
    "/admin/get-user",
    "/admin/list-user-sessions",
    "/admin/revoke-user-session",
    "/admin/revoke-user-sessions",
  ],
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID ?? "",
      clientSecret: process.env.GITHUB_CLIENT_SECRET ?? "",
    },
  },
  plugins: [
    admin({ ac, roles, adminRoles: ["admin"], adminUserIds: ADMIN_USER_IDS }),
    magicLink({
      // Staff accounts are created by an admin. Links go only to staff (participants use GitHub); the reply is the same
      // either way, so nobody learns which emails exist.
      disableSignUp: true,
      expiresIn: 15 * 60,
      sendMagicLink: async ({ email, url, metadata }, ctx) => {
        const [known] = await db
          .select({ id: user.id, role: user.role, banned: user.banned })
          .from(user)
          .where(eq(user.email, email.toLowerCase()));
        if (!known || known.banned || !isStaff(effectiveRoles(known.role, known.id, ADMIN_USER_IDS))) return;
        try {
          // Only the invite action (a server call, no Request) may ask for the briefing email.
          const invite = !ctx?.request && metadata?.invite && typeof metadata.invite === "object" ? (metadata.invite as { name?: unknown; roles?: unknown; inviter?: unknown }) : null;
          const content =
            invite && typeof invite.name === "string" && Array.isArray(invite.roles)
              ? inviteEmail(
                  invite.name,
                  invite.roles.filter((role): role is string => typeof role === "string"),
                  url,
                  parseInviter(invite.inviter),
                )
              : magicLinkEmail(url);
          await sendEmail({ to: email, ...content });
        } catch (error) {
          // A public request (it has a Request) gets the same reply as for an unknown email, or a delivery failure would
          // reveal staff membership. Server calls from the invite and resend actions have none and report the failure.
          if (!ctx?.request) throw error;
          console.error("[magic-link] delivery failed", error);
        }
      },
    }),
    nextCookies(),
  ],
});

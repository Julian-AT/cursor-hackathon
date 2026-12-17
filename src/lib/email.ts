import { SITE_URL } from "@/lib/site";

interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Sends one email through Resend's REST API (https://resend.com/docs/api-reference/emails/send-email). */
export async function sendEmail({ to, subject, html, text }: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("RESEND_API_KEY and EMAIL_FROM must be set to send email");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, html, text }),
  });
  if (!response.ok) throw new Error(`Resend rejected the email (${response.status}): ${await response.text()}`);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function strong(value: string): string {
  return `<strong class="fg" style="font-weight:600;color:#000000">${escapeHtml(value)}</strong>`;
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
const EVENT = "Grok Build Hackathon Vienna · Friday, December 18, 2026 · WU Library &amp; Learning Center";

// No background anywhere: the email sits on the mail app's own surface, light or dark. Inline colours are the light
// ones; apps that honour prefers-color-scheme (Apple Mail, iOS, Outlook.com via data-ogsc) switch the text to light.
// Gmail ignores both and inverts on its own, which works because nothing fixes a background.
const STYLE = `:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme:dark){.fg{color:#ededed!important}.muted{color:#a1a1aa!important}.box,.rule{border-color:#2e2e32!important}
.link{color:#7cb7ff!important}.btn{background:#ededed!important}.btn a{color:#0d0d0f!important}}
[data-ogsc] .fg{color:#ededed!important}[data-ogsc] .muted{color:#a1a1aa!important}[data-ogsc] .link{color:#7cb7ff!important}`;

export interface Inviter {
  name: string;
  email: string;
  /** An https avatar URL; the avatar row is left out without one. */
  image: string | null;
}

interface Page {
  title: string;
  preview: string;
  /** Trusted HTML: escape every dynamic part with `escapeHtml` or `strong`. */
  heading: string;
  /** Trusted HTML, one paragraph each. */
  paragraphs: string[];
  /** Inviter avatar → Grok Build tile, as in an invitation. */
  avatars?: { image: string; alt: string } | null;
  button: string;
  url: string;
  /** Trusted HTML for the small print under the rule. */
  footer: string[];
}

function page({ title, preview, heading, paragraphs, avatars, button, url, footer }: Page): string {
  const href = escapeHtml(url);
  const text = (html: string) => `<p class="fg" style="margin:16px 0;font-size:14px;line-height:24px;color:#000000">${html}</p>`;
  const small = (html: string) => `<p class="muted" style="margin:0 0 8px;font-size:12px;line-height:24px;color:#666666">${html}</p>`;
  const tile = (size: number) =>
    `<img src="${SITE_URL}/email/grok-build-tile.png" width="${size}" height="${size}" alt="Grok Build" style="display:block;border:0;border-radius:${Math.round(size / 4.4)}px">`;
  const avatarRow = avatars
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0"><tr>
<td align="right" width="45%"><img src="${escapeHtml(avatars.image)}" width="64" height="64" alt="${escapeHtml(avatars.alt)}" style="display:block;border:0;border-radius:50%"></td>
<td align="center" width="10%" class="muted" style="font-size:18px;line-height:64px;color:#666666;font-family:${FONT}">&rarr;</td>
<td align="left" width="45%">${tile(64)}</td>
</tr></table>`
    : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(title)}</title><style>${STYLE}</style></head>
<body style="margin:0 auto;padding:0 8px;font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preview)}</div>
<table role="presentation" class="box" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:465px;margin:40px auto;border:1px solid #eaeaea;border-radius:4px;border-collapse:separate">
<tr><td style="padding:20px;font-family:${FONT}">
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:32px auto 0"><tr><td>${tile(40)}</td></tr></table>
<h1 class="fg" style="margin:30px 0;padding:0;text-align:center;font-size:24px;line-height:32px;font-weight:400;color:#000000">${heading}</h1>
${paragraphs.map(text).join("\n")}
${avatarRow}
<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:32px auto"><tr>
<td class="btn" style="background:#000000;border-radius:4px"><a href="${href}" style="display:inline-block;padding:12px 20px;font-size:12px;font-weight:600;line-height:16px;color:#ffffff;text-decoration:none;font-family:${FONT}">${escapeHtml(button)}</a></td>
</tr></table>
${text(`or copy and paste this URL into your browser: <a href="${href}" class="link" style="color:#2563eb;text-decoration:none;word-break:break-all">${href}</a>`)}
<hr class="rule" style="width:100%;margin:26px 0;border:none;border-top:1px solid #eaeaea">
${footer.map(small).join("\n")}
</td></tr></table></body></html>`;
}

/** The sign-in link email: the mail app's own background, light or dark text to match it. */
export function magicLinkEmail(url: string): Omit<Email, "to"> {
  const note = "The link works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.";
  return {
    subject: "Your Backstage sign-in link · Grok Build Hackathon Vienna",
    text: `Sign in to Backstage, the staff tool of the Grok Build Hackathon Vienna:\n\n${url}\n\n${note}`,
    html: page({
      title: "Sign in to Backstage",
      preview: "Your sign-in link for Backstage. It works once and expires in 15 minutes.",
      heading: `Sign in to ${strong("Backstage")}`,
      paragraphs: ["Hello,", `use this link to sign in to ${strong("Backstage")}, the staff tool of the ${strong("Grok Build Hackathon Vienna")}.`],
      button: "Sign in to Backstage",
      url,
      footer: [escapeHtml(note), EVENT],
    }),
  };
}

const ROLE_WORDS: Record<string, string> = { judge: "Judge", mentor: "Mentor", crew: "Crew", admin: "Organiser" };

/**
 * The first email a new staff member gets: who invited them, as what, when, and to sign in now on the device they'll
 * use. With an inviter that has an avatar it shows inviter → Grok Build, like a team invitation.
 */
export function inviteEmail(name: string, roles: readonly string[], url: string, inviter?: Inviter | null): Omit<Email, "to"> {
  const what = roles.map((role) => ROLE_WORDS[role] ?? role).join(" and ");
  const duty = roles.includes("judge")
    ? "Judging starts after the build ends at 18:00. You score your teams remotely from their submission, repo and demo; the finalists pitch live."
    : "Backstage shows the teams and what needs doing on the day.";
  const device = "Sign in now, on the device you'll use on the day, so you stay signed in.";
  const note = "The link works once and expires in 15 minutes. You can ask for a new one on the sign-in page any time.";
  const invitedBy = inviter
    ? `${strong(inviter.name)} (<a href="mailto:${escapeHtml(inviter.email)}" class="link" style="color:#2563eb;text-decoration:none">${escapeHtml(inviter.email)}</a>) has invited you`
    : "You're invited";
  const avatar = inviter?.image?.startsWith("https://") ? { image: inviter.image, alt: `${inviter.name}'s picture` } : null;
  return {
    subject: "You're on the Grok Build Hackathon Vienna team · Backstage",
    text: `Hi ${name}, ${inviter ? `${inviter.name} (${inviter.email}) has invited you` : "you're invited"} to the team of the Grok Build Hackathon Vienna on Friday, December 18 (WU Library & Learning Center) as ${what}.\n\n${duty}\n\n${device}\n\n${url}\n\n${note}`,
    html: page({
      title: "Join the Grok Build Hackathon Vienna team",
      preview: `You're on the team as ${what}. Sign in to Backstage on the device you'll use on the day.`,
      heading: `Join ${strong("Grok Build Hackathon Vienna")} on ${strong("Backstage")}`,
      paragraphs: [
        `Hello ${escapeHtml(name)},`,
        `${invitedBy} to the ${strong("Grok Build Hackathon Vienna")} team as ${strong(what)}, on ${strong("Friday, December 18")} at the WU Library &amp; Learning Center.`,
        escapeHtml(duty),
      ],
      avatars: avatar,
      button: "Join the team",
      url,
      footer: [
        `This invitation was intended for <span class="fg" style="color:#000000">${escapeHtml(name)}</span>. ${escapeHtml(device)} ${escapeHtml(note)} If you were not expecting it, you can ignore this email.`,
        EVENT,
      ],
    }),
  };
}

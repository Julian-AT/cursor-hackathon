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
  return `<strong style="font-weight:600">${escapeHtml(value)}</strong>`;
}

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
const FOOTER = "Cursor Hackathon Vienna · Friday, December 18, 2026 · WU Library &amp; Learning Center";

// Light is the inline default; clients that honour prefers-color-scheme (Apple Mail, iOS, Outlook.com) switch to
// the site's dark palette. Gmail ignores it and may invert, so the logo sits on its own dark tile either way.
const STYLE = `:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme:dark){.bg{background:#0d0d0f!important}.card{background:#161618!important;border-color:#2a2a2d!important}
.fg{color:#ededed!important}.muted{color:#9f9fa6!important}.rule{border-color:#2a2a2d!important}
.btn{background:#ededed!important}.btn a{color:#0d0d0f!important}}
@media (max-width:520px){.pad{padding:32px 24px 28px!important}}`;

interface Page {
  title: string;
  preview: string;
  /** Trusted HTML: escape every dynamic part with `escapeHtml` or `strong`. */
  heading: string;
  /** Trusted HTML, one paragraph each. */
  paragraphs: string[];
  button: string;
  url: string;
  note: string;
}

function page({ title, preview, heading, paragraphs, button, url, note }: Page): string {
  const href = escapeHtml(url);
  const paragraph = (html: string) =>
    `<p class="fg" style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#0d0d0f">${html}</p>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(title)}</title><style>${STYLE}</style></head>
<body class="bg" style="margin:0;padding:0;background:#f4f4f5;font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preview)}</div>
<table role="presentation" class="bg" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px">
<tr><td class="pad" style="padding:40px 44px 32px;font-family:${FONT}">
<div style="text-align:center;padding-bottom:24px"><img src="${SITE_URL}/email/cursor-tile.png" width="48" height="48" alt="Cursor" style="display:inline-block;border:0;border-radius:11px"></div>
<h1 class="fg" style="margin:0 0 28px;text-align:center;font-size:24px;line-height:1.3;font-weight:400;letter-spacing:-0.01em;color:#0d0d0f">${heading}</h1>
${paragraphs.map(paragraph).join("\n")}
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:28px auto"><tr>
<td class="btn" style="background:#0d0d0f;border-radius:8px"><a href="${href}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ededed;text-decoration:none;font-family:${FONT}">${escapeHtml(button)}</a></td>
</tr></table>
<p class="muted" style="margin:0 0 28px;font-size:13px;line-height:1.6;color:#52525b">or copy and paste this URL into your browser: <a href="${href}" class="fg" style="color:#0d0d0f;word-break:break-all">${href}</a></p>
<hr class="rule" style="border:0;border-top:1px solid #e4e4e7;margin:0 0 20px">
<p class="muted" style="margin:0 0 8px;font-size:12px;line-height:1.6;color:#71717a">${escapeHtml(note)}</p>
<p class="muted" style="margin:0;font-size:12px;line-height:1.6;color:#71717a">${FOOTER}</p>
</td></tr></table></td></tr></table></body></html>`;
}

/** The sign-in link email: light by default, dark where the mail app follows the device. */
export function magicLinkEmail(url: string): Omit<Email, "to"> {
  const note = "The link works once and expires in 15 minutes. If you didn't ask for it, you can ignore this email.";
  return {
    subject: "Your Backstage sign-in link · Cursor Hackathon Vienna",
    text: `Sign in to Backstage, the staff tool of the Cursor Hackathon Vienna:\n\n${url}\n\n${note}`,
    html: page({
      title: "Sign in to Backstage",
      preview: "Your sign-in link for Backstage. It works once and expires in 15 minutes.",
      heading: `Sign in to ${strong("Backstage")}`,
      paragraphs: [`Use this link to sign in to Backstage, the staff tool of the ${strong("Cursor Hackathon Vienna")}.`],
      button: "Sign in",
      url,
      note,
    }),
  };
}

const ROLE_WORDS: Record<string, string> = { judge: "Judge", mentor: "Mentor", crew: "Crew", admin: "Organiser" };

/** The first email a new staff member gets: what they are, when, and to sign in now on the device they'll use. */
export function inviteEmail(name: string, roles: readonly string[], url: string): Omit<Email, "to"> {
  const what = roles.map((role) => ROLE_WORDS[role] ?? role).join(" and ");
  const duty = roles.includes("judge")
    ? "Judging starts after the build ends at 18:00. You score your teams remotely from their submission, repo and demo; the finalists pitch live."
    : "Backstage shows the teams and what needs doing on the day.";
  const device = "Sign in now, on the device you'll use on the day, so you stay signed in.";
  const note = "The link works once and expires in 15 minutes. You can ask for a new one on the sign-in page any time.";
  return {
    subject: "You're on the Cursor Hackathon Vienna team · Backstage",
    text: `Hi ${name}, you're on the team of the Cursor Hackathon Vienna on Friday, December 18 (WU Library & Learning Center) as ${what}.\n\n${duty}\n\n${device}\n\n${url}\n\n${note}`,
    html: page({
      title: "Join the Cursor Hackathon Vienna team",
      preview: `You're on the team as ${what}. Sign in to Backstage on the device you'll use on the day.`,
      heading: `Join the ${strong("Cursor Hackathon Vienna")} team`,
      paragraphs: [
        `Hi ${strong(name)},`,
        `you're on the team for ${strong("Friday, December 18")} at the WU Library &amp; Learning Center as ${strong(what)}.`,
        escapeHtml(duty),
        escapeHtml(device),
      ],
      button: "Sign in to Backstage",
      url,
      note,
    }),
  };
}

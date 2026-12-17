import { describe, expect, it } from "vitest";
import { inviteEmail, magicLinkEmail } from "@/lib/email";

const inviter = { name: "Anna Admin", email: "anna@example.test", image: "https://avatars.example.test/u/1.png" };

describe("email shell", () => {
  it("sets no background, so the mail app's own light or dark surface shows", () => {
    for (const { html } of [magicLinkEmail("https://x.test/in"), inviteEmail("Ada", ["judge"], "https://x.test/link", inviter)]) {
      expect(html).not.toMatch(/<body[^>]*background/i);
      expect(html).not.toMatch(/class="box"[^>]*background/i);
      expect(html).toContain('name="color-scheme" content="light dark"');
      expect(html).toContain("prefers-color-scheme:dark");
    }
  });

  it("keeps the reference layout: a 465px bordered box, a centered heading and a small button", () => {
    const { html } = magicLinkEmail("https://x.test/in");
    expect(html).toContain("max-width:465px");
    expect(html).toContain("border:1px solid #eaeaea");
    expect(html).toContain("font-size:24px");
    expect(html).toContain(">Sign in to Backstage</a>");
  });
});

describe("inviteEmail", () => {
  it("names the inviter with a mail link and shows their avatar next to the Grok Build tile", () => {
    const { html, text } = inviteEmail("Ada", ["judge"], "https://x.test/link", inviter);
    expect(html).toContain("Anna Admin");
    expect(html).toContain('href="mailto:anna@example.test"');
    expect(html).toContain('src="https://avatars.example.test/u/1.png"');
    expect(html).toContain("&rarr;");
    expect(text).toContain("Anna Admin (anna@example.test) has invited you");
  });

  it("drops the avatar row without an image, or with one that isn't https", () => {
    expect(inviteEmail("Ada", ["judge"], "https://x.test/link", { ...inviter, image: null }).html).not.toContain("&rarr;");
    expect(inviteEmail("Ada", ["judge"], "https://x.test/link", { ...inviter, image: "javascript:alert(1)" }).html).not.toContain("javascript:");
  });

  it("works without an inviter", () => {
    const { html } = inviteEmail("Ada", ["crew"], "https://x.test/link");
    expect(html).toContain("You're invited");
    expect(html).not.toContain("mailto:");
  });

  it("escapes the inviter's name and email", () => {
    const { html } = inviteEmail("Ada", ["crew"], "https://x.test/link", { name: "<b>x</b>", email: '"><script>', image: null });
    expect(html).not.toContain("<b>x</b>");
    expect(html).not.toContain("<script>");
  });
});

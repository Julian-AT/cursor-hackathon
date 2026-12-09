import { describe, expect, it } from "vitest";
import { defaultScope, filterRepos, inScope, parseRepoInput, type Repo, repoScopes } from "@/lib/github";

describe("parseRepoInput", () => {
  it.each([
    ["vercel/next.js", "vercel/next.js"],
    ["  vercel/ms  ", "vercel/ms"],
    ["https://github.com/vercel/ms", "vercel/ms"],
    ["https://www.github.com/vercel/ms.git", "vercel/ms"],
    ["https://github.com/vercel/ms/tree/main/src", "vercel/ms"],
    ["https://github.com/vercel/ms?tab=readme", "vercel/ms"],
    ["github.com/vercel/ms", "vercel/ms"],
    ["git@github.com:vercel/ms.git", "vercel/ms"],
  ])("parses %s", (input, expected) => {
    expect(parseRepoInput(input)).toBe(expected);
  });

  it.each(["", "vercel", "https://gitlab.com/a/b", "a/b/c", "a/..", "owner/re po", "https://github.com/vercel"])(
    "rejects %s",
    (input) => {
      expect(parseRepoInput(input)).toBeNull();
    },
  );
});

const repo = (fullName: string, description: string | null = null): Repo => ({
  id: fullName.length,
  nodeId: `R_${fullName}`,
  fullName,
  ownerAvatarUrl: `https://avatars.example/${fullName.split("/")[0]}`,
  description,
  pushedAt: null,
  language: null,
  isPrivate: false,
  defaultBranch: "main",
  homepage: null,
  topics: [],
  languages: [],
});

describe("filterRepos", () => {
  const repos = [repo("alice/agent-kit", "Agents for chemistry labs"), repo("bob/website"), repo("org/Lab-Notes")];

  it("returns everything for an empty query", () => {
    expect(filterRepos(repos, "  ")).toHaveLength(3);
  });

  it("matches name and description case-insensitively", () => {
    expect(filterRepos(repos, "LAB").map((r) => r.fullName)).toEqual(["alice/agent-kit", "org/Lab-Notes"]);
  });

  it("requires every word", () => {
    expect(filterRepos(repos, "agent chemistry").map((r) => r.fullName)).toEqual(["alice/agent-kit"]);
    expect(filterRepos(repos, "agent website")).toEqual([]);
  });
});

describe("repo scopes", () => {
  const repos = [repo("acme/agent"), repo("Alice/notes"), repo("acme/site"), repo("bob/fork")];

  it("lists each owner once, the viewer first, then by latest push", () => {
    expect(repoScopes(repos, "alice")).toEqual([
      { login: "Alice", avatarUrl: "https://avatars.example/Alice" },
      { login: "acme", avatarUrl: "https://avatars.example/acme" },
      { login: "bob", avatarUrl: "https://avatars.example/bob" },
    ]);
  });

  it("leaves the viewer out when they own none of the repos", () => {
    expect(repoScopes([repo("acme/agent")], "alice").map((scope) => scope.login)).toEqual(["acme"]);
    expect(repoScopes([], "alice")).toEqual([]);
  });

  it("opens on the current repo's owner, else the first scope", () => {
    const scopes = repoScopes(repos, "alice");
    expect(defaultScope(scopes, "ACME/agent")).toBe("acme");
    expect(defaultScope(scopes, "someone/else")).toBe("Alice");
    expect(defaultScope(scopes, null)).toBe("Alice");
    expect(defaultScope([], null)).toBeNull();
  });

  it("matches repos to a scope by owner, case-insensitively", () => {
    expect(repos.filter((r) => inScope(r, "ACME")).map((r) => r.fullName)).toEqual(["acme/agent", "acme/site"]);
    expect(repos.filter((r) => inScope(r, null))).toHaveLength(4);
  });
});

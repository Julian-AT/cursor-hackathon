import { describe, expect, it } from "vitest";
import { filterRepos, parseRepoInput, type Repo } from "@/lib/github";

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

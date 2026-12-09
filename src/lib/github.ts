const API = "https://api.github.com";
const MAX_REPO_PAGES = 3;

export interface Repo {
  id: number;
  /** GraphQL id, for looking up more about many repos in one call. */
  nodeId: string;
  fullName: string;
  ownerAvatarUrl: string;
  description: string | null;
  pushedAt: string | null;
  language: string | null;
  isPrivate: boolean;
  defaultBranch: string;
  homepage: string | null;
  topics: string[];
  /** Up to three languages by code size, largest first. */
  languages: string[];
}

interface GithubRepo {
  id: number;
  node_id: string;
  full_name: string;
  owner: { login: string; avatar_url: string };
  description: string | null;
  pushed_at: string | null;
  language: string | null;
  private: boolean;
  default_branch: string;
  homepage?: string | null;
  topics?: string[];
}

export interface GithubViewer {
  id: number;
  login: string;
}

/** An account or org that owns repos in the picker. */
export interface RepoScope {
  login: string;
  avatarUrl: string;
}

/**
 * The owners of the listed repos, the viewer first and the rest by their latest push (the list's own order).
 * The viewer is left out when they own none of the repos, so no scope is ever empty.
 */
export function repoScopes(repos: readonly Repo[], viewer: string): RepoScope[] {
  const scopes = new Map<string, RepoScope>();
  for (const repo of repos) {
    const login = repo.fullName.split("/")[0];
    const key = login.toLowerCase();
    if (!scopes.has(key)) scopes.set(key, { login, avatarUrl: repo.ownerAvatarUrl });
  }
  const own = scopes.get(viewer.toLowerCase());
  if (!own) return [...scopes.values()];
  scopes.delete(viewer.toLowerCase());
  return [own, ...scopes.values()];
}

/** The scope to open on: the current repo's owner when listed, else the first scope (the viewer when they own any). */
export function defaultScope(scopes: readonly RepoScope[], current: string | null): string | null {
  const owner = current?.split("/")[0].toLowerCase();
  return scopes.find((scope) => scope.login.toLowerCase() === owner)?.login ?? scopes[0]?.login ?? null;
}

/** Whether a repo belongs to the scope, by owner login. */
export function inScope(repo: Repo, scope: string | null): boolean {
  return scope === null || repo.fullName.split("/")[0].toLowerCase() === scope.toLowerCase();
}

const REPO_SEGMENT = /^[A-Za-z0-9_.-]{1,100}$/;

/** Accepts `owner/repo`, a github.com URL (https, bare, or SSH) and returns `owner/repo`, or null. */
export function parseRepoInput(input: string): string | null {
  const trimmed = input.trim();
  const match =
    /^(?:https?:\/\/)?(?:www\.)?github\.com[/:]([^/\s]+)\/([^/\s?#]+)/i.exec(trimmed) ??
    /^git@github\.com:([^/\s]+)\/([^/\s]+)$/i.exec(trimmed) ??
    /^([^/\s]+)\/([^/\s]+)$/.exec(trimmed);
  if (!match) return null;
  const owner = match[1];
  const repo = match[2].replace(/\.git$/i, "");
  if (!REPO_SEGMENT.test(owner) || !REPO_SEGMENT.test(repo) || repo === "." || repo === "..") return null;
  return `${owner}/${repo}`;
}

/** Case-insensitive match on name and description; every word of the query must appear. */
export function filterRepos(repos: readonly Repo[], query: string): Repo[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...repos];
  return repos.filter((repo) => {
    const haystack = `${repo.fullName} ${repo.description ?? ""}`.toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

function toRepo(repo: GithubRepo): Repo {
  return {
    id: repo.id,
    nodeId: repo.node_id,
    fullName: repo.full_name,
    ownerAvatarUrl: repo.owner.avatar_url,
    description: repo.description,
    pushedAt: repo.pushed_at,
    language: repo.language,
    isPrivate: repo.private,
    defaultBranch: repo.default_branch,
    homepage: repo.homepage || null,
    topics: repo.topics ?? [],
    languages: repo.language ? [repo.language] : [],
  };
}

async function github(path: string, token: string, accept = "application/vnd.github+json"): Promise<Response> {
  return fetch(`${API}${path}`, {
    headers: { Accept: accept, "X-GitHub-Api-Version": "2022-11-28", Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
}

async function githubJson<T>(path: string, token: string): Promise<T> {
  const res = await github(path, token);
  if (!res.ok) throw new Error(`GitHub ${path}: HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

interface LanguagesResponse {
  data?: { nodes: ({ languages?: { nodes: { name: string }[] } } | null)[] };
}

const LANGUAGES_QUERY = `query($ids: [ID!]!) {
  nodes(ids: $ids) { ... on Repository { languages(first: 3, orderBy: { field: SIZE, direction: DESC }) { nodes { name } } } }
}`;

/** Top three languages for up to 100 repos in one GraphQL call (REST would need one call per repo), in input order. */
async function topLanguagesBatch(nodeIds: string[], token: string): Promise<(string[] | null)[]> {
  const res = await fetch(`${API}/graphql`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: LANGUAGES_QUERY, variables: { ids: nodeIds } }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`GitHub GraphQL languages: HTTP ${res.status}`);
  const { data } = (await res.json()) as LanguagesResponse;
  return nodeIds.map((_, index) => data?.nodes[index]?.languages?.nodes.map((node) => node.name) ?? null);
}

/** Up to three languages by code size for each repo, keyed by node id; repos GitHub doesn't return are left out. */
export async function getTopLanguages(nodeIds: readonly string[], token: string): Promise<Record<string, string[]>> {
  const batches: string[][] = [];
  for (let start = 0; start < nodeIds.length; start += 100) batches.push(nodeIds.slice(start, start + 100));
  const results = await Promise.all(batches.map((batch) => topLanguagesBatch(batch, token)));
  const byId: Record<string, string[]> = {};
  results.forEach((languages, batch) =>
    languages.forEach((names, index) => {
      if (names) byId[batches[batch][index]] = names;
    }),
  );
  return byId;
}

/** Public repos the user owns, collaborates on, or can see through an org, most recently pushed first. */
export async function listPublicRepos(token: string): Promise<Repo[]> {
  const repos: Repo[] = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const batch = await githubJson<GithubRepo[]>(`/user/repos?visibility=public&sort=pushed&per_page=100&page=${page}`, token);
    repos.push(...batch.map(toRepo));
    if (batch.length < 100) break;
  }
  return repos;
}

export interface RepoPicker {
  /** The signed-in user's GitHub login. */
  viewer: string;
  repos: Repo[];
}

/** Everything the repo picker needs: the user's login (its default scope) and their public repos. */
export async function listRepoPicker(token: string): Promise<RepoPicker> {
  const [viewer, repos] = await Promise.all([getViewer(token), listPublicRepos(token)]);
  return { viewer: viewer.login, repos };
}

/** A repo by `owner/repo`, or null when it doesn't exist or isn't visible to the token. */
export async function getRepo(fullName: string, token: string): Promise<Repo | null> {
  const res = await github(`/repos/${fullName}`, token);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub /repos/${fullName}: HTTP ${res.status}`);
  return toRepo((await res.json()) as GithubRepo);
}

export async function getViewer(token: string): Promise<GithubViewer> {
  const { id, login } = await githubJson<GithubViewer>("/user", token);
  return { id, login };
}

/** The commit SHA at the tip of `branch`, or null for an empty repo (GitHub answers 409). */
export async function getHeadSha(fullName: string, branch: string, token: string): Promise<string | null> {
  const res = await github(`/repos/${fullName}/commits/${encodeURIComponent(branch)}`, token, "application/vnd.github.sha");
  if (res.status === 409) return null;
  if (!res.ok) throw new Error(`GitHub head of ${fullName}@${branch}: HTTP ${res.status}`);
  return (await res.text()).trim();
}

/** The repo's README as plain text, cut to `maxChars`, or null when it has none. */
export async function getReadme(fullName: string, token: string, maxChars: number): Promise<string | null> {
  const res = await github(`/repos/${fullName}/readme`, token, "application/vnd.github.raw");
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub README of ${fullName}: HTTP ${res.status}`);
  return (await res.text()).slice(0, maxChars);
}

interface GithubContributor {
  login?: string;
  type?: string;
}

/** Logins of the repo's human contributors, most commits first. */
export async function getContributorLogins(fullName: string, token: string): Promise<string[]> {
  const res = await github(`/repos/${fullName}/contributors?per_page=20`, token);
  // 204: empty repo; 403/422: the contributor list is too large for GitHub to compute.
  if (res.status === 204 || res.status === 403 || res.status === 422) return [];
  if (!res.ok) throw new Error(`GitHub contributors of ${fullName}: HTTP ${res.status}`);
  const contributors = (await res.json()) as GithubContributor[];
  return contributors.flatMap((c) => (c.type === "User" && c.login ? [c.login] : []));
}

interface GithubTree {
  tree: { path: string; type: string }[];
}

/** File paths at `ref`, at most `limit` of them, for a quick look at the project's shape. */
export async function getFilePaths(fullName: string, ref: string, token: string, limit: number): Promise<string[]> {
  const res = await github(`/repos/${fullName}/git/trees/${encodeURIComponent(ref)}?recursive=1`, token);
  if (res.status === 404 || res.status === 409) return [];
  if (!res.ok) throw new Error(`GitHub tree of ${fullName}@${ref}: HTTP ${res.status}`);
  const { tree } = (await res.json()) as GithubTree;
  return tree.filter((entry) => entry.type === "blob").map((entry) => entry.path).slice(0, limit);
}

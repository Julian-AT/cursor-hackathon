import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { type CliOptions, runDefaultAction, setLogLevel } from "repomix";
import { extract } from "tar";

/** Token cap for the packed repo sent to the model; the largest files are dropped until it fits. */
export const MAX_PACK_TOKENS = 120_000;

// Big files are skipped while streaming, so this only bounds download time; repos with assets or datasets are often 50–150 MB.
const MAX_ARCHIVE_BYTES = 250 * 1024 * 1024;
const MAX_FILE_BYTES = 512 * 1024;
const MAX_EXTRACTED_BYTES = 150 * 1024 * 1024;
const REPO_NAME = /^[\w.-]+\/[\w.-]+$/;
const REPOMIX_LOG_ERRORS_ONLY = 0;

const IGNORE = [
  "**/package-lock.json",
  "**/pnpm-lock.yaml",
  "**/yarn.lock",
  "**/bun.lock",
  "**/*.lock",
  "**/dist/**",
  "**/build/**",
  "**/.next/**",
  "**/out/**",
  "**/coverage/**",
  "**/vendor/**",
  "**/*.min.js",
  "**/*.map",
  "**/*.svg",
];

export interface PackedRepo {
  text: string;
  totalFiles: number;
  totalTokens: number;
  droppedFiles: string[];
}

/** Largest files to leave out so the rest fits in `budget` tokens. */
export function filesOverBudget(fileTokenCounts: Record<string, number>, budget: number): string[] {
  let total = Object.values(fileTokenCounts).reduce((sum, tokens) => sum + tokens, 0);
  const dropped: string[] = [];
  for (const [file, tokens] of Object.entries(fileTokenCounts).sort((a, b) => b[1] - a[1])) {
    if (total <= budget) break;
    dropped.push(file);
    total -= tokens;
  }
  return dropped;
}

/** Downloads a GitHub repo's tarball into `dir`: regular files only, with size caps for the archive, each file, and the whole tree. */
async function downloadRepo(fullName: string, ref: string | undefined, dir: string, token?: string) {
  const url = `https://api.github.com/repos/${fullName}/tarball${ref ? `/${encodeURIComponent(ref)}` : ""}`;
  const res = await fetch(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok || !res.body) throw new Error(`GitHub tarball for ${fullName}: HTTP ${res.status}`);

  let received = 0;
  const capped = res.body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > MAX_ARCHIVE_BYTES) {
          controller.error(new Error(`${fullName} archive is larger than ${MAX_ARCHIVE_BYTES} bytes`));
          return;
        }
        controller.enqueue(chunk);
      },
    }),
  );

  let extracted = 0;
  await extract({
    input: capped,
    cwd: dir,
    strip: 1,
    filter: (_path, entry) => {
      if (entry.type === "Directory") return true;
      if (entry.type !== "File" || entry.size > MAX_FILE_BYTES || extracted + entry.size > MAX_EXTRACTED_BYTES) return false;
      extracted += entry.size;
      return true;
    },
  });
}

async function packDirectory(dir: string, output: string, extraIgnore: readonly string[]) {
  const options: CliOptions = {
    output,
    style: "xml",
    compress: true,
    removeComments: true,
    removeEmptyLines: true,
    ignore: [...IGNORE, ...extraIgnore].join(","),
    // The repo is untrusted: never load its repomix config or anything outside it.
    skipLocalConfig: true,
    skipGlobalConfig: true,
    confineToBaseDir: true,
    skipMigration: true,
    quiet: true,
  };
  // `quiet` hides the spinner, but the log level is only set by repomix's CLI entry, not runDefaultAction.
  setLogLevel(REPOMIX_LOG_ERRORS_ONLY);
  const { packResult } = await runDefaultAction([dir], dir, options);
  return { packResult, text: await readFile(output, "utf8") };
}

/** Packs a public GitHub repo into one LLM-ready text with repomix, capped at `MAX_PACK_TOKENS`. */
export async function packRepo(fullName: string, ref?: string, token?: string): Promise<PackedRepo> {
  if (!REPO_NAME.test(fullName)) throw new Error(`Not a GitHub repo name: ${fullName}`);
  const work = path.join(tmpdir(), `repo-${randomUUID()}`);
  const dir = path.join(work, "repo");
  await mkdir(dir, { recursive: true });
  try {
    await downloadRepo(fullName, ref, dir, token);
    let packed = await packDirectory(dir, path.join(work, "pack.xml"), []);
    const { fileTokenCounts, totalTokens } = packed.packResult;
    const overhead = totalTokens - Object.values(fileTokenCounts).reduce((sum, tokens) => sum + tokens, 0);
    const droppedFiles = filesOverBudget(fileTokenCounts, MAX_PACK_TOKENS - overhead);
    if (droppedFiles.length) packed = await packDirectory(dir, path.join(work, "pack-trimmed.xml"), droppedFiles);
    return {
      text: packed.text,
      totalFiles: packed.packResult.totalFiles,
      totalTokens: packed.packResult.totalTokens,
      droppedFiles,
    };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

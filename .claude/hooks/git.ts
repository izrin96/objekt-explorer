import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Review } from "./review-rules";

// A git hook (lefthook runs the tests before a push) sets GIT_DIR, which would win over `cwd`.
export const plainEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));

export function git(dir: string, ...args: string[]): string | null {
  if (!existsSync(dir)) return null;
  const run = Bun.spawnSync(["git", "-c", "core.quotePath=false", ...args], { cwd: dir, env: plainEnv(), stderr: "ignore" });
  return run.exitCode === 0 ? run.stdout.toString().trim() : null;
}

/** The checkout a folder is in. A session may work in another worktree than the one it began in. */
export const worktreeOf = (dir: string): string =>
  git(dir, "rev-parse", "--show-toplevel") ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

export const lines = (text: string | null): string[] => (text ? text.split("\n") : []);

/** One folder for every worktree, since a review of one branch is needed when main merges it. */
export function reviewsDir(dir: string): string {
  const common = git(dir, "rev-parse", "--path-format=absolute", "--git-common-dir");
  return join(common ?? dir, "agent-reviews");
}

export function readReviews(dir: string): Review[] {
  const folder = reviewsDir(dir);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")) as Review);
}

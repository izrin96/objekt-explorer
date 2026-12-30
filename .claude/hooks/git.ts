import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { type GitStep, refPushedToMain, type Review } from "./review-rules";
import { type Process, processes } from "./workspace-rules";

// A git hook (lefthook runs the tests before a push) sets GIT_DIR, which would win over `cwd`.
export const plainEnv = () =>
  Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));

export function git(dir: string, ...args: string[]): string | null {
  if (!existsSync(dir)) return null;
  const run = Bun.spawnSync(["git", "-c", "core.quotePath=false", ...args], { cwd: dir, env: plainEnv(), stderr: "ignore" });
  return run.exitCode === 0 ? run.stdout.toString().trim() : null;
}

/** A session may work in another worktree than the one it began in. */
export const worktreeOf = (dir: string): string =>
  git(dir, "rev-parse", "--show-toplevel") ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

/** The worktree `dir` is in and the main checkout, which owns the env files; none outside git. */
export function checkoutsOf(dir: string): string[] {
  const found = git(
    dir,
    "rev-parse",
    "--path-format=absolute",
    "--show-toplevel",
    "--git-common-dir",
  );
  if (!found) return [];
  const [worktree, common] = lines(found);
  return [...new Set([worktree, dirname(common)])];
}

export const lines = (text: string | null): string[] => (text ? text.split("\n") : []);

/** The commits a step would bring to main; none when it moves another branch. */
export function commitsForMain(step: GitStep): string[] {
  const { dir, moved } = step;
  const isBranch =
    moved && (moved.isNew || git(dir, "rev-parse", "--verify", `refs/heads/${moved.to}`));
  const branch = isBranch ? moved.to : git(dir, "branch", "--show-current");
  if (!branch) return [];
  if (step.kind === "merge") return branch === "main" ? step.refs : [];
  const pushed = refPushedToMain(step, branch);
  return pushed ? [pushed] : [];
}

/** The answer of the Orca app; null when it isn't running. */
export function orca<T>(...args: string[]): T | null {
  if (!Bun.which("orca")) return null;
  const run = Bun.spawnSync(["orca", ...args, "--json"], { stderr: "ignore", timeout: 5000 });
  return run.exitCode === 0 ? (JSON.parse(run.stdout.toString()).result as T) : null;
}

export function cwdsOfProcesses(): Process[] {
  const run = Bun.spawnSync(
    ["lsof", "-a", "-d", "cwd", "-u", String(process.getuid?.()), "-Fpcn"],
    { stderr: "ignore" },
  );
  return processes(run.stdout.toString());
}

export function sharedReviewsDir(dir: string): string {
  const common = git(dir, "rev-parse", "--path-format=absolute", "--git-common-dir");
  return join(common ?? dir, "agent-reviews");
}

export function readReviews(dir: string): Review[] {
  const folder = sharedReviewsDir(dir);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")) as Review);
}

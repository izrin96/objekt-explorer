import { basename } from "node:path";

import { type Command, commandsIn, gitCall } from "./shell";

export const ORCA_CREATE =
  "orca worktree create --name <name> --branch <branch> --base-branch <commit sha> --setup run --json";

const valueOf = (words: string[], option: string) =>
  words.find((word) => word.startsWith(`${option}=`))?.slice(option.length + 1) ??
  (words.includes(option) ? words[words.indexOf(option) + 1] : undefined);

function isOrcaCreate({ words }: Command): boolean {
  if (!/(^|\/)orca$/.test(words[0] ?? "") || words.includes("--help")) return false;
  const [, group, verb] = words;
  if (group === "worktree") return verb === "create";
  const target = valueOf(words, "--worktree") ?? "";
  return group === "orchestration" && verb === "worker-start" && target.startsWith("new-");
}

/** Orca's own defaults are another commit and, at times, no setup. */
export function missingInOrcaCreate(command: string, cwd: string): string[] {
  return commandsIn(command, cwd)
    .filter(isOrcaCreate)
    .flatMap(({ words }) => [
      ...(valueOf(words, "--base-branch") ? [] : ["--base-branch <commit sha>"]),
      ...(valueOf(words, "--setup") === "run" ? [] : ["--setup run"]),
    ]);
}

const NOT_A_WORKSPACE = new Set(["--detach", "-d", "-h", "--help"]);

/** The repositories a command adds a worktree to by hand; a detached one is a scratch checkout. */
export function handMadeWorktrees(command: string, cwd: string): string[] {
  return commandsIn(command, cwd).flatMap((step) => {
    const call = gitCall(step);
    const adds = call?.verb === "worktree" && call.args[0] === "add";
    return adds && !call.args.some((arg) => NOT_A_WORKSPACE.has(arg)) ? [call.dir] : [];
  });
}

type Worktree = { path: string; branch: string | null; locked: boolean };

/** Reads `git worktree list --porcelain`, whose first entry is the main checkout. */
export function linkedWorktrees(porcelain: string): Worktree[] {
  return porcelain
    .split("\n\n")
    .slice(1)
    .map((entry) => ({
      path: /^worktree (.+)$/m.exec(entry)?.[1] ?? "",
      branch: /^branch refs\/heads\/(.+)$/m.exec(entry)?.[1] ?? null,
      locked: /^locked/m.test(entry),
    }));
}

/** A workspace just made from main also has nothing ahead of it; only its reflog tells them apart. */
export const hasOwnCommits = (reflogSubjects: string[]): boolean =>
  reflogSubjects.some((subject) => /^(commit|cherry-pick|revert|am)\b/.test(subject));

export type Process = { pid: number; name: string; cwd: string };

/** Reads `lsof -d cwd -Fpcn`. */
export function processes(lsof: string): Process[] {
  return [...lsof.matchAll(/^p(\d+)\nc(.*)\nfcwd\nn(.*)$/gm)].map(([, pid, name, cwd]) => ({
    pid: Number(pid),
    name,
    cwd,
  }));
}

export const isInside = (path: string, folder: string): boolean =>
  path === folder || path.startsWith(`${folder}/`);

/** Orca keeps idle shells open in every workspace. */
export const isWork = ({ name }: Process): boolean => !/^(zsh|bash|sh|fish|login)$/.test(name);

export const isDevServer = ({ name }: Process): boolean => /^(bun|node|turbo)$/.test(name);

const PROTECTED = /^(prodcopy.*|main|postgres|indexer_local|indexer_spike|template\d)$/;

/** Two underscores end the workspace's name, so `trade` never takes a database of `trade-row-hints`. */
export function testDatabasesOf(worktree: string, databases: string[]): string[] {
  const prefix = `${basename(worktree).replaceAll("-", "_")}__`;
  return databases.filter((name) => name.startsWith(prefix) && !PROTECTED.test(name));
}

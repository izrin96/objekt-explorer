import { basename } from "node:path";

import { type Command, commandsIn, gitCall } from "./shell";

export const ORCA_CREATE =
  "orca worktree create --name <name> --branch <branch> --base-branch <commit sha> --setup run --json";

const valueOf = (words: string[], option: string) =>
  words.find((word) => word.startsWith(`${option}=`))?.slice(option.length + 1) ??
  (words.includes(option) ? words[words.indexOf(option) + 1] : undefined);

function createsWorkspace({ words }: Command): boolean {
  if (!/(^|\/)orca$/.test(words[0] ?? "") || words.includes("--help")) return false;
  const verbAt = words.findIndex((word, at) => at > 0 && !word.startsWith("-"));
  const [group, verb] = words.slice(verbAt);
  if (group === "worktree") return verb === "create";
  const target = valueOf(words, "--worktree") ?? "";
  return group === "orchestration" && verb === "worker-start" && target.startsWith("new-");
}

/** Orca creates that would start from its own default commit, or without the setup script. */
export const incompleteOrcaCreates = (command: string, cwd: string) =>
  commandsIn(command, cwd)
    .filter(createsWorkspace)
    .map(({ words, dir }) => ({
      dir,
      repo: ["--repo", "--project", "--project-host-setup"]
        .map((option) => valueOf(words, option))
        .find(Boolean),
      missing: [
        ...(valueOf(words, "--base-branch") ? [] : ["--base-branch <commit sha>"]),
        ...(valueOf(words, "--setup") === "run" ? [] : ["--setup run"]),
      ],
    }))
    .filter(({ missing }) => missing.length > 0);

export type OrcaRepo = { id: string; path: string; displayName: string };

export const isRepo = ({ id, path, displayName }: OrcaRepo, selector: string): boolean =>
  [id, path, displayName, `id:${id}`, `path:${path}`, `name:${displayName}`].includes(selector);

const NOT_A_WORKSPACE = new Set(["--detach", "-d", "-h", "--help"]);

export function handMadeWorktrees(command: string, cwd: string): string[] {
  return commandsIn(command, cwd).flatMap((step) => {
    const call = gitCall(step);
    const adds = call?.verb === "worktree" && call.args[0] === "add";
    return adds && !call.args.some((arg) => NOT_A_WORKSPACE.has(arg)) ? [call.dir] : [];
  });
}

/** Git lists the main checkout first; it is left out. */
export function linkedWorktrees(porcelain: string) {
  return porcelain
    .split("\n\n")
    .slice(1)
    .map((entry) => ({
      path: /^worktree (.+)$/m.exec(entry)?.[1] ?? "",
      branch: /^branch refs\/heads\/(.+)$/m.exec(entry)?.[1] ?? null,
      locked: /^locked/m.test(entry),
    }));
}

/**
 * A workspace just made from main, or moved up to it for its next task, looks merged too; only the
 * reflog (newest first) tells them apart. A rebase says nothing either way.
 */
export function hasFinishedWork(reflog: string[]): boolean {
  const own = /^(commit|cherry-pick|revert|am)\b/;
  const newest = reflog.find((subject) => !subject.startsWith("rebase")) ?? "";
  return (own.test(newest) || newest.includes(": Merge made")) && reflog.some((s) => own.test(s));
}

export type Process = { pid: number; name: string; cwd: string };

export const processes = (lsof: string): Process[] =>
  [...lsof.matchAll(/^p(\d+)\nc(.*)\nfcwd\nn(.*)$/gm)].map(([, pid, name, cwd]) => ({
    pid: Number(pid),
    name,
    cwd,
  }));

export const isInside = (path: string, folder: string): boolean =>
  path === folder || path.startsWith(`${folder}/`);

/** Orca keeps idle shells open in every workspace. */
export const isWork = ({ name }: Process): boolean => !/^(zsh|bash|sh|fish|login)$/.test(name);

export type Running = { parent: number; command: string };

export const commandLines = (ps: string): Map<number, Running> =>
  new Map(
    [...ps.matchAll(/^\s*(\d+)\s+(\d+)\s+(.*)$/gm)].map(([, pid, parent, command]) => [
      Number(pid),
      { parent: Number(parent), command },
    ]),
  );

/** The scripts of the root, web, worker and indexer package.json that keep running. */
const DEV_SERVER =
  /^(\S*\/)?(bun|node|turbo)( (run|--\S+))*( (\S*\/)?(vite|turbo))?( run)? (dev|start|preview|src\/index\.ts|lib\/main\.js|server\.ts)( |$)/;

export const isDevServer = (command: string): boolean => DEV_SERVER.test(command);

export function withAncestors(pid: number, running: Map<number, Running>): Set<number> {
  const line = new Set<number>();
  for (let at: number | undefined = pid; at && !line.has(at); at = running.get(at)?.parent) {
    line.add(at);
  }
  return line;
}

const PROTECTED = /^(prodcopy.*|main|postgres|indexer_local|indexer_spike|template\d)$/;

/** Two underscores end the workspace's name, so `trade` never takes a database of `trade-row-hints`. */
const prefixOf = (worktree: string) => `${basename(worktree).replaceAll("-", "_")}__`;

/** `a-b` and `a_b` share a prefix, and `a` begins `a--b`: a name that fits two workspaces is nobody's. */
export function testDatabasesOf(worktree: string, others: string[], databases: string[]): string[] {
  return databases.filter(
    (name) =>
      name.startsWith(prefixOf(worktree)) &&
      !PROTECTED.test(name) &&
      !others.some((other) => name.startsWith(prefixOf(other))),
  );
}

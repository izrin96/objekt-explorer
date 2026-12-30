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

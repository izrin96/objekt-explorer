// PostToolUse hook (Bash): after an agent's merge into main, or push of it, name the workspaces
// that are done with. It deletes nothing.
import { basename } from "node:path";

import { commitsForMain, cwdsOfProcesses, git, lines, orca } from "./git";
import { gitSteps } from "./review-rules";
import { hasOwnCommits, isInside, isWork, linkedWorktrees } from "./workspace-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";
if (!/\bgit\b[\s\S]*\b(merge|push)\b/.test(command)) process.exit(0);
const step = gitSteps(command, input.cwd ?? process.cwd()).find(
  (candidate) => commitsForMain(candidate).length > 0,
);
if (!step) process.exit(0);
const { dir } = step;

const merged = new Set(
  ["main", "origin/main"].flatMap((ref) =>
    lines(git(dir, "for-each-ref", "--format=%(refname:short)", `--merged=${ref}`, "refs/heads")),
  ),
);
const done = linkedWorktrees(git(dir, "worktree", "list", "--porcelain") ?? "").filter(
  ({ path, branch, locked }) =>
    branch !== null &&
    branch !== "main" &&
    !locked &&
    merged.has(branch) &&
    hasOwnCommits(lines(git(dir, "reflog", "show", "--format=%gs", `refs/heads/${branch}`))) &&
    git(path, "status", "--porcelain") === "",
);
if (done.length === 0) process.exit(0);

const working = cwdsOfProcesses().filter(isWork);
const free = done.filter(({ path }) => !working.some(({ cwd }) => isInside(cwd, path)));
if (free.length === 0) process.exit(0);

const managed = orca<{ worktrees: { path: string }[] }>("worktree", "list")?.worktrees ?? [];
const removal = ({ path }: { path: string }) =>
  managed.some((worktree) => worktree.path === path)
    ? `orca worktree rm --worktree "path:${path}" --run-hooks --delete-branch --json`
    : `git worktree remove "${path}"`;
const additionalContext = `Finished workspaces: all their commits are in main and nothing runs there. Remove the ones made for this work, and name the others to the owner.\n${free
  .map((worktree) => `- ${basename(worktree.path)}: ${removal(worktree)}`)
  .join("\n")}`;
console.log(
  JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } }),
);

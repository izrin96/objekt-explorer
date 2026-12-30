// PreToolUse hook (Bash): a new workspace comes from Orca, at an exact commit and with the repo's
// setup. Exit 2 blocks.
import { checkoutsOf, orca } from "./git";
import { handMadeWorktrees, missingInOrcaCreate, ORCA_CREATE } from "./workspace-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";
const cwd: string = input.cwd ?? process.cwd();

function block(reason: string): never {
  console.error(reason);
  process.exit(2);
}

const missing = missingInOrcaCreate(command, cwd);
if (missing.length > 0) {
  block(
    `Blocked: add ${missing.join(" and ")}. Without them Orca starts from the default branch and may leave out the env files and dependencies.`,
  );
}

const byHand = handMadeWorktrees(command, cwd);
if (byHand.length > 0) {
  const known = orca<{ repos: { path: string }[] }>("repo", "list")?.repos.map(({ path }) => path);
  if (byHand.some((dir) => checkoutsOf(dir).some((path) => known?.includes(path)))) {
    block(
      `Blocked: Orca makes the workspaces of this repo: ${ORCA_CREATE}\nA scratch checkout of a commit is free: git worktree add --detach <path> <commit>.`,
    );
  }
}

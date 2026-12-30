// PreToolUse (Bash): a new workspace of this repo comes from Orca, at an exact commit and with the
// repo's setup. Exit 2 blocks.
import { checkoutsOf, orca } from "./git";
import {
  handMadeWorktrees,
  incompleteOrcaCreates,
  isRepo,
  ORCA_CREATE,
  type OrcaRepo,
} from "./workspace-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";
const cwd: string = input.cwd ?? process.cwd();

const incomplete = incompleteOrcaCreates(command, cwd);
const byHand = handMadeWorktrees(command, cwd);
if (incomplete.length + byHand.length === 0) process.exit(0);

const mainOf = (dir: string) => checkoutsOf(dir).at(-1);
const ours = mainOf(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const known = orca<{ repos: OrcaRepo[] }>("repo", "list")?.repos.find(({ path }) => path === ours);
if (!known) process.exit(0);

const wrong = incomplete.find(({ repo, dir }) =>
  repo ? isRepo(known, repo) : mainOf(dir) === ours,
);
if (wrong) {
  console.error(
    `Blocked: add ${wrong.missing.join(" and ")}. Without them Orca starts from the default branch and may leave out the env files and dependencies.`,
  );
  process.exit(2);
}
if (byHand.some((dir) => mainOf(dir) === ours)) {
  console.error(
    `Blocked: Orca makes the workspaces of this repo: ${ORCA_CREATE}\nA scratch checkout of a commit is free: git worktree add --detach <path> <commit>.`,
  );
  process.exit(2);
}

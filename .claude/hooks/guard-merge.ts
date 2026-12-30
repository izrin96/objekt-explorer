// PreToolUse hook (Bash): an agent's merge into main, or push of it, waits until the commits that
// would be new there were reviewed. record-review.ts keeps what each reviewer read. Exit 2 blocks.
// The owner's own merges in a terminal never pass here.
import { git, lines, readReviews } from "./git";
import {
  filesWithNewComments,
  gitSteps,
  neededReviews,
  refPushedToMain,
  type ReviewKind,
} from "./review-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";
if (!/\bgit\b[\s\S]*\b(merge|push)\b/.test(command)) process.exit(0);
if (/\bOWNER_SKIPS_REVIEW=1\b/.test(command)) process.exit(0);

const HOW: Record<ReviewKind, string> = {
  code: "run the mattpocock-skills:code-review skill",
  comments: "run the pstack:no-comments skill (its comment-sicko agent)",
  interface: "start the ui-reviewer agent",
};

const missing = new Map<ReviewKind, string[]>();
const after = new Map<ReviewKind, string[]>();

function check(dir: string, head: string, onMain: string[]) {
  const known = onMain.map((ref) => `^${ref}`);
  const incoming = new Set(lines(git(dir, "rev-list", head, ...known)));
  const reviews = readReviews(dir).filter((review) => incoming.has(review.head));
  const covered = (kind: ReviewKind) =>
    new Set(
      reviews
        .filter((review) => review.kind === kind)
        .flatMap((review) => lines(git(dir, "rev-list", `${review.base}..${review.head}`))),
    );
  const read = {
    code: covered("code"),
    comments: covered("comments"),
    interface: covered("interface"),
  };
  const commented = filesWithNewComments(git(dir, "diff", `${onMain[0]}...${head}`) ?? "");
  const log = git(dir, "log", "--no-merges", "--name-only", "--format=%x00%H%n%h %s", head, ...known);
  for (const entry of (log ?? "").split("\0").slice(1)) {
    const [commit, name, ...files] = entry.split("\n").filter(Boolean);
    for (const kind of neededReviews(files, commented)) {
      if (read[kind].has(commit)) continue;
      const followsReview = reviews.some(
        (r) => r.kind === kind && git(dir, "merge-base", r.head, commit) === r.head,
      );
      const list = followsReview ? after : missing;
      list.set(kind, [...(list.get(kind) ?? []), name]);
    }
  }
}

for (const step of gitSteps(command, input.cwd ?? process.cwd())) {
  const { dir, moved } = step;
  const isBranch = moved && (moved.isNew || git(dir, "rev-parse", "--verify", `refs/heads/${moved.to}`));
  const branch = isBranch ? moved.to : git(dir, "branch", "--show-current");
  if (!branch) continue;
  const heads =
    step.kind === "push" ? [refPushedToMain(step, branch)] : branch === "main" ? step.refs : [];
  const onMain = step.kind === "push" ? ["origin/main"] : ["main", "origin/main"];
  for (const ref of heads) {
    const head = ref && git(dir, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`);
    const known = onMain.filter((name) => git(dir, "rev-parse", "--verify", "--quiet", name));
    if (head && known.length > 0) check(dir, head, known);
  }
}

const report = (list: Map<ReviewKind, string[]>, line: (kind: ReviewKind) => string) =>
  [...list].map(([kind, commits]) => `- ${line(kind)}: ${commits.join(", ")}`).join("\n");

if (missing.size > 0) {
  console.error(
    `Blocked: main takes reviewed changes only. Still to do:\n${report(missing, (kind) => `${kind} review, ${HOW[kind]}`)}\n\n` +
      `Tell the reviewer to end its report with the line "Reviewed: <code|comments|interface> <base sha>..<head sha>" for the commits it read; that line is what counts. One that already finished can be asked for it with SendMessage. ` +
      `Only when the owner says to go without a review, put OWNER_SKIPS_REVIEW=1 before the git command.`,
  );
  process.exit(2);
}

if (after.size > 0) {
  const note = `Commits made after their review:\n${report(after, (kind) => kind)}\nTell the owner if one is more than a fix the review asked for.`;
  console.log(
    JSON.stringify({
      systemMessage: note,
      hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: note },
    }),
  );
}

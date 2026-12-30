// PreToolUse hook (Bash): an agent's merge into main, or push of it, waits until the change was
// reviewed. record-review.ts keeps what each reviewer read. Exit 2 blocks. The owner's own merges
// in a terminal never pass here.
import { resolve } from "node:path";

import { git, lines, readReviews } from "./review-git";
import {
  addsComment,
  gitSteps,
  neededReviews,
  pushedToMain,
  type Review,
  type ReviewKind,
  SOURCE,
} from "./review-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";
if (!/\bgit\b[\s\S]*\b(merge|push)\b/.test(command)) process.exit(0);
if (/\bOWNER_SKIPS_REVIEW=1\b/.test(command)) process.exit(0);

const HOW: Record<ReviewKind, string> = {
  code: "code: run the mattpocock-skills:code-review skill (an agent that did not write the change)",
  comments: "comments: run the pstack:no-comments skill (its comment-sicko agent)",
  interface: "interface: start the ui-reviewer agent",
};

type Change = { name: string; base: string; head: string };

function changesOf(dir: string, from: string, to: string): Change[] {
  return lines(git(dir, "rev-list", "--first-parent", "--parents", `${from}..${to}`)).map((line) => {
    const [commit, first, second] = line.split(" ");
    const subject = git(dir, "log", "-1", "--format=%h %s", commit) ?? commit;
    return { name: subject, base: first, head: second ?? commit };
  });
}

const missing: string[] = [];
const after: string[] = [];

function check(dir: string, change: Change, reviews: Review[]) {
  const start = git(dir, "merge-base", change.base, change.head);
  if (!start) return;
  const files = lines(git(dir, "diff", "--name-only", start, change.head));
  const sources = files.filter((file) => SOURCE.test(file));
  const commented =
    sources.length > 0 && addsComment(git(dir, "diff", start, change.head, "--", ...sources) ?? "");
  const commits = lines(git(dir, "rev-list", "--no-merges", change.head, `^${change.base}`));
  for (const kind of neededReviews(files, commented)) {
    const read = new Set<string>();
    const reachable = new Set<string>();
    for (const review of reviews.filter((r) => r.kind === kind)) {
      if (git(dir, "merge-base", review.head, change.head) !== review.head) continue;
      for (const c of lines(git(dir, "rev-list", `${review.base}..${review.head}`))) read.add(c);
      for (const c of lines(git(dir, "rev-list", review.head, `^${change.base}`))) reachable.add(c);
    }
    const unread = commits.filter((c) => !read.has(c));
    const range = `${start.slice(0, 9)}..${change.head.slice(0, 9)}`;
    if (reachable.size === 0 || unread.some((c) => reachable.has(c))) {
      missing.push(`- ${change.name} (${range}): ${HOW[kind]}`);
    } else if (unread.length > 0) {
      const names = unread.map((c) => git(dir, "log", "-1", "--format=%h %s", c)).join(", ");
      after.push(`${kind} review of ${change.name} came before: ${names}`);
    }
  }
}

for (const step of gitSteps(command, input.cwd ?? process.cwd(), resolve)) {
  const branch = step.onMain ? "main" : git(step.dir, "branch", "--show-current");
  if (!branch) continue;
  if (step.kind === "merge") {
    if (branch !== "main") continue;
    for (const ref of step.refs) {
      const head = git(step.dir, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`);
      if (head) check(step.dir, { name: ref, base: "main", head }, readReviews(step.dir));
    }
  } else {
    const source = pushedToMain(step, branch);
    if (!source) continue;
    for (const change of changesOf(step.dir, "origin/main", source)) {
      check(step.dir, change, readReviews(step.dir));
    }
  }
}

if (missing.length > 0) {
  console.error(
    `Blocked: main takes reviewed changes only. Still to do:\n${missing.join("\n")}\n\n` +
      `Tell each reviewer to end its report with a line like "Reviewed: code <base>..<head>" (or comments, interface) naming the commits it read; that line is what counts. A reviewer that already finished can be asked for it with SendMessage. ` +
      `Only when the owner says to go without a review, put OWNER_SKIPS_REVIEW=1 before the git command.`,
  );
  process.exit(2);
}

if (after.length > 0) {
  const note = `Commits nobody reviewed: ${after.join("; ")}. Tell the owner if one is more than a review fix.`;
  console.log(
    JSON.stringify({
      systemMessage: note,
      hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: note },
    }),
  );
}

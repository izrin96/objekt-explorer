// SubagentStop hook: when a reviewer's report ends with "Reviewed: <kind> <base>..<head>", keep
// that range in the shared .git folder, where guard-merge.ts looks for it. A line that can't count
// goes back to the reviewer once.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { git, sharedReviewsDir, worktreeOf } from "./git";
import { HOW, mayReview, parseReviews } from "./review-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const cwd = worktreeOf(input.cwd ?? process.cwd());
const agentType: string = input.agent_type ?? "";

const refused: string[] = [];
for (const review of parseReviews(input.last_assistant_message ?? "")) {
  const range = `${review.base}..${review.head}`;
  if (!mayReview(review.kind, agentType)) {
    refused.push(
      `A ${review.kind} review by "${agentType}" does not count. Send your report again without that line, and say in it that whoever started you still has to ${HOW[review.kind]}.`,
    );
    continue;
  }
  const head = git(cwd, "rev-parse", "--verify", "--quiet", `${review.head}^{commit}`);
  const base = head && git(cwd, "merge-base", review.base, head);
  if (!head || !base || base === head) {
    refused.push(
      `${range} names no commits of this repository. Send your report again with a line that names the commits you read.`,
    );
    continue;
  }
  const dir = sharedReviewsDir(cwd);
  mkdirSync(dir, { recursive: true });
  const name = `${review.kind}-${base.slice(0, 12)}-${head.slice(0, 12)}.json`;
  writeFileSync(join(dir, name), JSON.stringify({ kind: review.kind, base, head, agentType }));
}

if (refused.length > 0 && !input.stop_hook_active) {
  const reason = `The review was not recorded. ${refused.join(" ")}`;
  console.log(JSON.stringify({ decision: "block", reason }));
}

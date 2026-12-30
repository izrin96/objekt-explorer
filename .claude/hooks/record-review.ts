// SubagentStop hook: when a reviewer's report ends with "Reviewed: <kind> <base>..<head>", keep
// that range in the shared .git folder, where guard-merge.ts looks for it.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { git, reviewsDir } from "./review-git";
import { mayReview, parseReviews } from "./review-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const reviews = parseReviews(input.last_assistant_message ?? "");
if (reviews.length === 0) process.exit(0);

const cwd: string = input.cwd ?? process.cwd();
const agentType: string = input.agent_type ?? "";
const transcript = await Bun.file(input.agent_transcript_path ?? "")
  .text()
  .catch(() => "");
const committed = /"command":"(?:[^"\\]|\\.)*\bgit (?:-C \S+ )?commit\b/.test(transcript);

const refused: string[] = [];
for (const review of reviews) {
  const base = git(cwd, "rev-parse", "--verify", "--quiet", `${review.base}^{commit}`);
  const head = git(cwd, "rev-parse", "--verify", "--quiet", `${review.head}^{commit}`);
  if (!base || !head || base === head || git(cwd, "merge-base", base, head) !== base) {
    refused.push(`${review.base}..${review.head} is not a range of commits`);
    continue;
  }
  if (!mayReview(review.kind, agentType, committed)) {
    refused.push(`a ${review.kind} review by "${agentType}" does not count`);
    continue;
  }
  const dir = reviewsDir(cwd);
  mkdirSync(dir, { recursive: true });
  const record = { kind: review.kind, base, head, agentType, agentId: input.agent_id };
  writeFileSync(join(dir, `${review.kind}-${base.slice(0, 12)}-${head.slice(0, 12)}.json`), JSON.stringify(record));
}

if (refused.length > 0) {
  console.log(JSON.stringify({ systemMessage: `Review not recorded: ${refused.join("; ")}.` }));
}

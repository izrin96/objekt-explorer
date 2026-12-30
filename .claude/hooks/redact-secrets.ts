// PostToolUse and PostToolUseFailure hook: a secret from .env or .env.local does not reach Claude in
// a tool's result. Claude Code lets no hook change the result of a failed call, so there the leak is
// only named. An error here leaves the result as it was: a hook that exits 1 is ignored.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { checkoutsOf } from "./git";
import { mapStrings, redactor, secretsIn } from "./secret-rules";

const input = await Bun.stdin.json();
const project = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const checkouts = new Set([project, input.cwd ?? project].flatMap(checkoutsOf));

const secretsFrom = (...files: string[]) =>
  [...checkouts]
    .flatMap((checkout) => files.map((file) => join(checkout, file)))
    .filter(existsSync)
    .flatMap((path) => secretsIn(readFileSync(path, "utf8")));

const redact = redactor(secretsFrom(".env.local", ".env"), secretsFrom(".env.example"));
const names = new Set<string>();
const updatedToolOutput = mapStrings(input.tool_response ?? input.error, (text) => {
  const safe = redact(text);
  if (safe !== text) for (const [, name] of safe.matchAll(/\[redacted (\w+)\]/g)) names.add(name);
  return safe;
});

if (names.size > 0) {
  const hookEventName: string = input.hook_event_name;
  const additionalContext = `This failed call showed secrets: ${[...names].join(", ")}. Don't repeat them, and tell the owner to replace them.`;
  const answer = hookEventName === "PostToolUse" ? { updatedToolOutput } : { additionalContext };
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName, ...answer } }));
}

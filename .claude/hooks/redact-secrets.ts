// PostToolUse and PostToolUseFailure: hides env secrets in a tool's result. A failed call's result
// can't be changed, so there the leak is only named. A non-zero exit leaves the result as it was.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { checkoutsOf } from "./git";
import { mapStrings, redactor, secretsIn } from "./secret-rules";

const input = await Bun.stdin.json();
const project = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const checkouts = [...new Set([project, input.cwd ?? project].flatMap(checkoutsOf))];

const notes: string[] = [];
function read(checkout: string, file: string): string {
  const path = join(checkout, file);
  if (!existsSync(path)) return "";
  try {
    return readFileSync(path, "utf8");
  } catch {
    notes.push(`${path} can't be read, so its secrets are not hidden here. Tell the owner.`);
    return "";
  }
}

const secrets = [".env.local", ".env"].flatMap((file) =>
  checkouts.flatMap((checkout) => secretsIn(read(checkout, file))),
);
const redact = redactor(secrets, checkouts.map((dir) => read(dir, ".env.example")).join("\n"));
const shown = new Set<string>();
const updatedToolOutput = mapStrings(input.tool_response ?? input.error, (text) => {
  const safe = redact(text);
  if (safe !== text) for (const [, name] of safe.matchAll(/\[redacted (\w+)\]/g)) shown.add(name);
  return safe;
});

const hookEventName: string = input.hook_event_name;
const failed = hookEventName === "PostToolUseFailure";
if (failed && shown.size > 0) {
  notes.push(
    `This failed call showed secrets: ${[...shown].join(", ")}. Don't repeat them, and tell the owner to replace them.`,
  );
}
if (shown.size > 0 || notes.length > 0) {
  const hookSpecificOutput = {
    hookEventName,
    ...(shown.size > 0 && !failed && { updatedToolOutput }),
    ...(notes.length > 0 && { additionalContext: notes.join("\n") }),
  };
  console.log(JSON.stringify({ hookSpecificOutput }));
}

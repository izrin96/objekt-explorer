// PreToolUse hook (Edit|MultiEdit|Write): files that are generated, or that a shipped migration
// pins, are never edited by hand. Exit 2 blocks.
import { execFileSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { worktreeOf } from "./git";

const input = await Bun.stdin.json().catch(() => ({}));
const file: unknown = input?.tool_input?.file_path;
if (typeof file !== "string") process.exit(0);

let folder = dirname(file);
while (!existsSync(folder)) folder = dirname(folder);
const root = worktreeOf(realpathSync(folder));
const path = relative(root, join(realpathSync(folder), relative(folder, file))).replaceAll("\\", "/");

function block(reason: string): never {
  console.error(reason);
  process.exit(2);
}

if (path.startsWith("apps/web/src/paraglide/") || path === "apps/web/src/routeTree.gen.ts") {
  block(
    `Blocked: ${path} is generated: it is regenerated (bun run paraglide:compile in apps/web, or the dev server for the route tree) and never edited by hand. Change the source it is built from.`,
  );
}

if (/^\.(agents|claude)\/skills\/openspec(-[^/]+)?\//.test(path)) {
  block(
    `Blocked: ${path} is \`openspec update\` output: regenerate it with that command, never edit it by hand.`,
  );
}

const text = `${input.tool_input.content ?? ""}${JSON.stringify(input.tool_input.edits ?? input.tool_input.new_string ?? "")}`;
if (/(^|\/)\.env(\.local)?$/.test(path) && text.includes("[redacted ")) {
  block(
    `Blocked: this would write a hidden value over the real one in ${path}. Change it with a command that leaves the other lines alone.`,
  );
}

const shipped =
  /^packages\/db\/migrations\/.+\/migration\.sql$/.test(path) ||
  path.startsWith("packages/db/indexer-migrations/") ||
  path.startsWith("apps/indexer/db/migrations/");
if (shipped && existsSync(file) && onMain(path)) {
  block(
    `Blocked: ${path} is a shipped migration and is never edited. Generate a new migration instead (bun run --filter=@repo/db db:generate for the main database; the indexer's are written by hand as a new file).`,
  );
}

function onMain(relativePath: string): boolean {
  try {
    execFileSync("git", ["cat-file", "-e", `origin/main:${relativePath}`], {
      cwd: root,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

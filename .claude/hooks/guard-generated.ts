// PreToolUse hook (Edit|MultiEdit|Write): files that are generated, or that a shipped migration
// pins, are never edited by hand. Exit 2 blocks.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { relative } from "node:path";

const input = await Bun.stdin.json().catch(() => ({}));
const file: unknown = input?.tool_input?.file_path;
if (typeof file !== "string") process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
// an agent working in .claude/worktrees/<name> edits the same layout one level down
const path = relative(root, file)
  .replaceAll("\\", "/")
  .replace(/^\.claude\/worktrees\/[^/]+\//, "");

function block(reason: string): never {
  console.error(reason);
  process.exit(2);
}

if (path.startsWith("apps/web/src/paraglide/") || path === "apps/web/src/routeTree.gen.ts") {
  block(
    `Blocked: ${path} is generated: it is regenerated (bun run paraglide:compile in apps/web, or the dev server for the route tree) and never edited by hand. Change the source it is built from.`,
  );
}

if (/^\.claude\/skills\/openspec-[^/]+\//.test(path) || path.startsWith(".claude/commands/opsx/")) {
  block(
    `Blocked: ${path} is \`openspec update\` output: regenerate it with that command, never edit or symlink it.`,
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

// shipped means merged: a migration still only on this branch can be fixed before it merges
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

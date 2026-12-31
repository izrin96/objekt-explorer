// PreToolUse hook (Bash): no command is given .env or .env.local to read. Claude Code applies the
// Read deny rules in settings.json to file commands it knows, but only after other hooks rewrote
// the command: the owner's rtk hook makes `cat .env` into `rtk read .env`, which it does not know.
// Exit 2 blocks.
import { readsEnvFile } from "./secret-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";

if (readsEnvFile(command)) {
  console.error(
    "Blocked: .env and .env.local hold production secrets and are never read by hand. `.env.example` lists the names. A script takes a value from process.env, run with `bun --env-file=<path>`, and prints none of it; a database is read with `bun run db:read`. To add a line, use `echo NAME=value >> .env.local`; ask the user to change one. To search for the name itself, write the dot as `\\.env`.",
  );
  process.exit(2);
}

// PreToolUse hook (Bash): no command is given .env or .env.local to read. The deny rules in
// settings.json stop the Read tool, but they judge a command after other hooks rewrote it: the
// owner's rtk hook turns `cat .env` into `rtk read .env`, which they let through. Exit 2 blocks.
import { readsEnvFile } from "./secret-rules";

const input = await Bun.stdin.json().catch(() => ({}));
const command: string = input?.tool_input?.command ?? "";

if (/\.env/.test(command) && readsEnvFile(command)) {
  console.error(
    "Blocked: .env and .env.local hold production secrets and are never read by hand. `.env.example` lists the names. A script takes a value from process.env, run with `bun --env-file=<path>`, and prints none of it; a database is read with `bun run db:read`. To search for the name itself, write the dot as `\\.env`.",
  );
  process.exit(2);
}

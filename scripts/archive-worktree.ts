// Orca runs this before it removes a workspace: stops its dev servers and drops its test databases.
// A non-zero exit keeps the workspace.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

import { checkoutsOf, cwdsOfProcesses, git } from "../.claude/hooks/git";
import { isLocalHost } from "../.claude/hooks/secret-rules";
import {
  commandLines,
  isDevServer,
  isInside,
  linkedWorktrees,
  testDatabasesOf,
  withAncestors,
} from "../.claude/hooks/workspace-rules";

const folder = realpathSync(process.argv[2] ?? process.cwd());
const [worktree, main] = checkoutsOf(folder);
if (worktree !== folder || !main) {
  console.error(`${folder} is not the top folder of a linked worktree, so nothing was cleaned up.`);
  process.exit(1);
}

// Orca looks for unsaved work only after this script.
if (git(worktree, "status", "--porcelain") !== "") {
  console.error(`${worktree} has changes that are not committed, so nothing was cleaned up.`);
  process.exit(1);
}

function servers() {
  const ps = Bun.spawnSync(["ps", "-axww", "-o", "pid=,ppid=,command="]).stdout.toString();
  const running = commandLines(ps);
  const spared = withAncestors(process.pid, running);
  return cwdsOfProcesses()
    .filter(({ pid, cwd }) => isInside(cwd, worktree) && !spared.has(pid))
    .map(({ pid }) => ({ pid, command: running.get(pid)?.command ?? "" }))
    .filter(({ command }) => isDevServer(command));
}

function signal(name: "SIGTERM" | "SIGKILL") {
  for (const { pid, command } of servers()) {
    console.log(`${name} ${pid} ${command}`);
    try {
      process.kill(pid, name);
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ESRCH")) throw error;
    }
  }
}

signal("SIGTERM");
for (let tries = 0; tries < 10 && servers().length > 0; tries++) await Bun.sleep(300);
signal("SIGKILL");

const envFile = join(worktree, ".env.local");
const address = existsSync(envFile) && parseEnv(readFileSync(envFile, "utf8")).DATABASE_URL;
const url = address ? URL.parse(address) : null;
if (!url || !isLocalHost(url.hostname)) {
  console.log("No local DATABASE_URL in .env.local: no database was touched.");
  process.exit(0);
}

url.pathname = "/postgres";
url.search = "";
const sql = new Bun.SQL(url.href, { max: 1, connectionTimeout: 5 });
const found: { datname: string }[] = await sql`SELECT datname FROM pg_database`;
const others = linkedWorktrees(git(worktree, "worktree", "list", "--porcelain") ?? "")
  .map(({ path }) => path)
  .filter((path) => path !== worktree);
const names = found.map(({ datname }) => datname);
for (const name of testDatabasesOf(worktree, others, names)) {
  await sql`DROP DATABASE IF EXISTS ${sql(name)} WITH (FORCE)`;
  console.log(`Dropped database ${name}`);
}
await sql.close();

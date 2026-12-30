// Orca runs this (orca.yaml) before it removes a workspace: stops the dev servers started in it and
// drops its local test databases, the ones named <folder with - as _>__<anything>. It may run
// again. Orca keeps the workspace when this fails.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

import { checkoutsOf, cwdsOfProcesses } from "../.claude/hooks/git";
import { isLocalHost } from "../.claude/hooks/secret-rules";
import { isDevServer, isInside, testDatabasesOf } from "../.claude/hooks/workspace-rules";

const folder = realpathSync(process.argv[2] ?? process.cwd());
const [worktree, main] = checkoutsOf(folder);
if (worktree !== folder || !main) {
  console.error(`${folder} is not the top folder of a linked worktree, so nothing was cleaned up.`);
  process.exit(1);
}

const self = [process.pid, process.ppid];
const servers = () =>
  cwdsOfProcesses().filter(
    (running) =>
      isDevServer(running) && isInside(running.cwd, worktree) && !self.includes(running.pid),
  );

function signal(name: "SIGTERM" | "SIGKILL") {
  for (const { pid, name: program, cwd } of servers()) {
    console.log(`${name} ${program} ${pid} in ${cwd}`);
    try {
      process.kill(pid, name);
    } catch {
      // its parent took it along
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
const names = found.map(({ datname }) => datname);
for (const name of testDatabasesOf(worktree, names)) {
  await sql`DROP DATABASE IF EXISTS ${sql(name)} WITH (FORCE)`;
  console.log(`Dropped database ${name}`);
}
await sql.close();

// Runs one read-only query and prints it as tab-separated rows, without printing the address.
//   bun run db:read <prod|prod-indexer|local> "<sql>"     or pipe the SQL in
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseEnv } from "node:util";

import { Client, type QueryArrayConfig } from "pg";

const TARGETS: Record<string, { file: string; key: string }> = {
  prod: { file: ".env", key: "DATABASE_URL" },
  "prod-indexer": { file: ".env", key: "INDEXER_DATABASE_URL" },
  local: { file: ".env.local", key: "DATABASE_URL" },
};
const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
const TIMEOUT = "30s";

// A read-only transaction still lets a superuser run COPY ... TO PROGRAM, so only reads get in.
const READ = /^(?:\s|--[^\n]*\n|\/\*[\s\S]*?\*\/|\()*(?:select|with|explain|show|table|values)\b/i;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const [name = "", argument] = process.argv.slice(2);
const target = TARGETS[name];
if (!target) fail(`Usage: bun run db:read <${Object.keys(TARGETS).join("|")}> "<sql>"`);

const text = argument ?? (await Bun.stdin.text());
if (!READ.test(text)) fail("Only SELECT, WITH, EXPLAIN, SHOW, TABLE and VALUES run here.");

const path = join(import.meta.dir, "../../..", target.file);
if (!existsSync(path)) fail(`${target.file} is missing.`);
// The parser's own error would print the address.
const url = URL.parse(parseEnv(readFileSync(path, "utf8"))[target.key] ?? "");
if (!url) fail(`${target.key} in ${target.file} is missing or is not a URL.`);
if (name === "local" && !LOCAL_HOSTS.includes(url.hostname)) {
  fail(`${target.key} in ${target.file} is not a local address.`);
}
url.searchParams.delete("options");

const client = new Client({
  connectionString: url.href,
  connectionTimeoutMillis: 10_000,
  // Values as Postgres prints them: no rounding, no time zone shift.
  types: { getTypeParser: () => (value: string) => value },
});

try {
  await client.connect();
  await client.query("BEGIN READ ONLY");
  // Set here, not on the connection: pgbouncer shares connections between clients. It also stops
  // the query on the server when this script is killed.
  await client.query(`SET LOCAL statement_timeout = '${TIMEOUT}'`);
  // "extended" takes one statement only, so the text can't end this transaction and start another.
  const query: QueryArrayConfig & { queryMode: "extended" } = {
    text,
    queryMode: "extended",
    rowMode: "array",
  };
  const result = await client.query<(string | null)[]>(query);
  await client.query("ROLLBACK");

  const cell = (value: string | null) =>
    value === null ? "NULL" : value.replaceAll("\t", "\\t").replaceAll("\n", "\\n");
  console.log(result.fields.map((field) => field.name).join("\t"));
  for (const row of result.rows) console.log(row.map(cell).join("\t"));
  console.error(`(${result.rows.length} rows, ${name})`);
} catch (error) {
  const { message, code, hint } = error as { message?: string; code?: string; hint?: string };
  console.error([code, message, hint].filter(Boolean).join(": ") || "The query failed.");
  process.exitCode = 1;
} finally {
  await client.end();
}

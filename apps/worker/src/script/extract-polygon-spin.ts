/**
 * Writes the input files of `restore-polygon-spin.ts` from two plain-SQL dumps, read as text: no
 * database is touched and nothing leaves this machine.
 *
 *   bun run src/script/extract-polygon-spin.ts --polygon ~/Downloads/Polygon_dump.sql --backup ~/Desktop/backup_test.sql --out tmp/polygon
 *
 * `--polygon` is the Polygon indexer's dump (`objekt` with serials, `transfer` without hashes);
 * `--backup` is the indexer just before the 2025 merge (`transfer_old` with hashes,
 * `objekt_owner_mapping`). The pool is every objekt the spin address holds in `--polygon`.
 *
 *   objekts.tsv    token id, serial, minted, received, collection slug
 *   transfers.tsv  token id, timestamp, hash, from, to (lowercase Polygon addresses)
 *   map2025.tsv    Polygon wallet, the Abstract wallet most of its tokens went to
 *   disagree.tsv   token id, why the two dumps differ about its transfers; the restore skips these
 */
import { createReadStream, mkdirSync, createWriteStream } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";

import { Addresses } from "@repo/lib";

import {
  type DumpSummary,
  addToSummary,
  dumpsDisagree,
  majorityWallets,
} from "@/lib/polygon-spin-restore";

const TAG = "[extract-polygon-spin]";

const { values: args } = parseArgs({
  options: {
    polygon: { type: "string" },
    backup: { type: "string" },
    out: { type: "string", default: "tmp/polygon" },
  },
  strict: true,
});
if (!args.polygon || !args.backup) {
  console.error(`${TAG} pass --polygon <dump> and --backup <dump>`);
  process.exit(1);
}

/** Calls `onRow` with the fields of every row of the tables in `wanted`, in file order. */
async function readTables(
  path: string,
  wanted: ReadonlySet<string>,
  onRow: (table: string, fields: string[]) => void,
) {
  let table: string | null = null;
  let keep = false;
  const lines = createInterface({ input: createReadStream(path), crlfDelay: Infinity });
  for await (const line of lines) {
    if (table === null) {
      if (line.startsWith("COPY ")) {
        table = line.split(" ")[1]!;
        keep = wanted.has(table);
      }
    } else if (line === "\\.") {
      table = null;
    } else if (keep) {
      onRow(table, line.split("\t"));
    }
  }
}

const iso = (ms: number) => new Date(ms).toISOString();
const pool = new Map<string, { serial: string; minted: number; received: number; slug: string }>();
const inPolygon = new Map<string, DumpSummary>();
let withoutSerial = 0;

// the objekt table comes before the transfer table in the dump, so the pool is complete by then
await readTables(args.polygon, new Set(["public.objekt", "public.transfer"]), (table, f) => {
  if (table === "public.objekt") {
    if (f[3]!.toLowerCase() !== Addresses.SPIN) return;
    if (f[1] === "\\N") withoutSerial += 1;
    else
      pool.set(f[0]!, { serial: f[1]!, minted: Number(f[4]), received: Number(f[5]), slug: f[6]! });
  } else if (pool.has(f[4]!)) {
    inPolygon.set(
      f[4]!,
      addToSummary(inPolygon.get(f[4]!), Math.floor(Number(f[3]) / 1000), f[2]!.toLowerCase()),
    );
  }
});
console.log(
  `${TAG} pool: ${pool.size} objekts held by spin (${withoutSerial} without a serial left out)`,
);

mkdirSync(args.out, { recursive: true });
const transfersOut = createWriteStream(`${args.out}/transfers.tsv`);
const inBackup = new Map<string, DumpSummary>();
const receivers = new Map<string, Map<string, number>>();
let transferRows = 0;

await readTables(
  args.backup,
  new Set(["public.objekt_owner_mapping", "public.transfer_old"]),
  (table, f) => {
    if (table === "public.objekt_owner_mapping") {
      const polygon = f[2]!.toLowerCase();
      const abstract = f[3]!.toLowerCase();
      const counts = receivers.get(polygon) ?? new Map<string, number>();
      counts.set(abstract, (counts.get(abstract) ?? 0) + 1);
      receivers.set(polygon, counts);
      return;
    }
    // id, hash, from, to, timestamp (UTC, no zone), token_id, objekt_id, collection_id
    const tokenId = f[6]!;
    if (!pool.has(tokenId)) return;
    const at = Date.parse(`${f[4]!.replace(" ", "T")}Z`);
    const from = f[2]!.toLowerCase();
    const to = f[3]!.toLowerCase();
    inBackup.set(tokenId, addToSummary(inBackup.get(tokenId), Math.floor(at / 1000), to));
    transfersOut.write(`${tokenId}\t${iso(at)}\t${f[1]}\t${from}\t${to}\n`);
    transferRows += 1;
  },
);
await new Promise((resolve) => transfersOut.end(resolve));

const disagree: string[] = [];
const objektLines: string[] = [];
for (const [id, objekt] of pool) {
  const reason = dumpsDisagree(inPolygon.get(id), inBackup.get(id));
  if (reason) disagree.push(`${id}\t${reason}`);
  objektLines.push(
    `${id}\t${objekt.serial}\t${iso(objekt.minted)}\t${iso(objekt.received)}\t${objekt.slug}`,
  );
}
const map = majorityWallets(receivers);
await Bun.write(`${args.out}/objekts.tsv`, `${objektLines.join("\n")}\n`);
await Bun.write(`${args.out}/disagree.tsv`, disagree.length ? `${disagree.join("\n")}\n` : "");
await Bun.write(
  `${args.out}/map2025.tsv`,
  `${[...map].map(([polygon, abstract]) => `${polygon}\t${abstract}`).join("\n")}\n`,
);

console.log(
  `${TAG} wrote ${objektLines.length} objekts, ${transferRows} transfers, ${map.size} wallets, ` +
    `${disagree.length} tokens the dumps disagree on`,
);

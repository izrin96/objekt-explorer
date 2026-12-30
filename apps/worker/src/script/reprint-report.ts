/**
 * Compares the reprint rule with what Cosmo told connected accounts (`cosmo_objekt.variant`), over
 * every mint since the sale opened. Cosmo's answers are left out of the walk, so this judges the
 * rule alone and not what the job wrote. It writes nothing, and refuses to start unless both
 * connections are read-only:
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' INDEXER_RPC_ENDPOINT=<a Base endpoint> \
 *     bun run --env-file=../../.env src/script/reprint-report.ts
 *
 * Each grid costs one RPC call, so a public endpoint makes this slow.
 */
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { cosmoObjekt } from "@repo/db/schema";
import { eq, inArray, isNotNull, sql } from "drizzle-orm";

import { readSpan, settledUntil, SPAN_MS } from "@/lib/reprint-db";
import {
  type Decision,
  decideReprints,
  REPRINT_SALES,
  COSMO_REPRINT_VARIANT,
  REPRINTS_FROM,
} from "@/lib/reprint-rule";

const SAMPLE = 20;

function fail(message: string): never {
  console.error(`[reprint-report] refused: ${message}`);
  process.exit(1);
}

for (const [name, handle] of [
  ["app", db],
  ["indexer", indexer],
] as const) {
  const { rows } = await handle.execute<{ transaction_read_only: string }>(
    sql`show transaction_read_only`,
  );
  if (rows[0]?.transaction_read_only !== "on") {
    fail(
      `the ${name} connection is writable: pass PGOPTIONS='-c default_transaction_read_only=on'`,
    );
  }
}

const until = await settledUntil();
if (until === null) fail("the chain can't be read, see above");

const cosmo = new Map(
  (
    await db
      .select({ tokenId: cosmoObjekt.tokenId, variant: cosmoObjekt.variant })
      .from(cosmoObjekt)
      .where(isNotNull(cosmoObjekt.variant))
  ).map((row) => [row.tokenId, row.variant]),
);

const nameOf = ({ mint }: Decision) =>
  `${mint.tokenId} ${mint.season} ${mint.member} ${mint.collectionNo}, ${new Date(mint.at).toISOString()}`;

const walked = new Set<string>();
const knownReprints = new Set<string>();
const ways = new Map<
  string,
  { reprint: number; original: number; agree: number; differ: number }
>();
const differing: string[] = [];
const undecided: string[] = [];
const outsideSale: string[] = [];
const oddWords = new Map<string, number>();
const SOLD_CLASSES = new Set(REPRINT_SALES.map((sale) => sale.class));

for (let from = REPRINTS_FROM; from < until; from += SPAN_MS) {
  const to = Math.min(from + SPAN_MS, until);
  const facts = await readSpan(from, to);
  for (const decision of decideReprints({ ...facts, knownReprints, cosmo: new Map() }, from, to)) {
    const { mint, reprint, way } = decision;
    walked.add(mint.tokenId);
    if (reprint) knownReprints.add(mint.tokenId);
    const said = cosmo.get(mint.tokenId);
    if (reprint === null) {
      undecided.push(`${nameOf(decision)}${said ? `, Cosmo: ${said}` : ""}`);
      continue;
    }
    if (way === null && SOLD_CLASSES.has(mint.class)) outsideSale.push(nameOf(decision));

    const key = way ?? "none of them";
    const tally = ways.get(key) ?? { reprint: 0, original: 0, agree: 0, differ: 0 };
    ways.set(key, tally);
    tally[reprint ? "reprint" : "original"]++;
    if (said === undefined || said === null) continue;
    if (said !== COSMO_REPRINT_VARIANT && said !== "none") {
      oddWords.set(said, (oddWords.get(said) ?? 0) + 1);
    }
    if ((said === COSMO_REPRINT_VARIANT) === reprint) tally.agree++;
    else {
      tally.differ++;
      differing.push(
        `${nameOf(decision)}, by ${key}: site ${reprint ? "reprint" : "original"}, Cosmo ${said}`,
      );
    }
  }
}

const unjudgedIds = [...cosmo]
  .filter(([tokenId, said]) => said === COSMO_REPRINT_VARIANT && !walked.has(tokenId))
  .map(([tokenId]) => tokenId);
const unjudged = await indexer
  .select({ id: objekts.id, slug: collections.slug, mintedAt: objekts.mintedAt })
  .from(objekts)
  .innerJoin(collections, eq(objekts.collectionId, collections.id))
  .where(inArray(objekts.id, unjudgedIds));

function list(title: string, lines: string[], sample = SAMPLE) {
  console.log(`\n${title}: ${lines.length}`);
  for (const line of lines.slice(0, sample)) console.log(`  ${line}`);
  if (lines.length > sample) console.log(`  and ${lines.length - sample} more`);
}

console.log(
  `Mints from ${new Date(REPRINTS_FROM).toISOString()} to ${new Date(until).toISOString()}; Cosmo variants held: ${cosmo.size}`,
);
console.table(Object.fromEntries(ways));
if (oddWords.size > 0) console.log("Variants other than REPRINT:", Object.fromEntries(oddWords));
list("Cosmo disagrees", differing, differing.length);
list(
  "Cosmo says reprint, but the rule does not cover the objekt or it was minted too recently",
  unjudged.map((row) => `${row.id} ${row.slug}, ${row.mintedAt}`),
);
list("Specials with no grid found, or one of several that differ", undecided);
list("First and Double minted outside their sale with no spin before them", outsideSale);
process.exit(0);

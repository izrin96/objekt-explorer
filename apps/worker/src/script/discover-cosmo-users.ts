/**
 * Cosmo ids are sequential from 1, with gaps (deleted accounts) that return
 * USER_NOT_FOUND. Ids already cached with a `cosmo_id` are skipped, so a rerun
 * only asks for what is still missing. Past the highest cached id the walk stops
 * after STOP_AFTER_MISSES consecutive misses, which catches new signups.
 *
 * An account Cosmo shows at a wallet other than our row's is never written (see
 * `lib/discover-users.ts`); its id is listed at the end and it waits for its
 * `address_map` entry. That makes FULL=1 safe while Cosmo keeps moving accounts.
 *
 * Env:
 *   DRY_RUN=1      fetch but do not write
 *   FULL=1         also refetch ids that are already cached (picks up renames)
 *   FROM=<id>      first id to check (default 1)
 *   TO=<id>        last id to check (default: until the miss streak ends it)
 *   CONCURRENCY=n  requests in flight (default 5)
 *
 *   DRY_RUN=1 FROM=680000 bun run --env-file=../../.env src/script/discover-cosmo-users.ts
 *   bun run --env-file=../../.env src/script/discover-cosmo-users.ts
 */
import { fetchUserProfile } from "@repo/cosmo/server/user";
import { db } from "@repo/db";
import { userAddress } from "@repo/db/schema";
import { cacheUsers } from "@repo/lib/server/user";
import { FetchError } from "ofetch";

import { createKnownUsers } from "../lib/discover-users";

const DRY_RUN = process.env.DRY_RUN === "1";
const FULL = process.env.FULL === "1";
const FROM = Number(process.env.FROM ?? 1);
const TO = process.env.TO ? Number(process.env.TO) : undefined;
const CONCURRENCY = Number(process.env.CONCURRENCY ?? 5);

const STOP_AFTER_MISSES = 2000;
const WRITE_BATCH = 500;
const LOG_EVERY = 1000;
const TOKEN_TTL_MS = 60_000;
// profiles are artist-scoped, but nickname and address are the same for every artist
const ARTIST = "artms";

const COSMO_KEY = process.env.COSMO_KEY;
if (!COSMO_KEY) {
  console.error("[discover users] COSMO_KEY env var is not set");
  process.exit(1);
}

let token = "";
let tokenReadAt = 0;

async function getToken() {
  if (Date.now() - tokenReadAt < TOKEN_TTL_MS) return token;
  const row = await db.query.accessToken.findFirst();
  if (!row) throw new Error("No access token in db");
  token = row.accessToken;
  tokenReadAt = Date.now();
  return token;
}

type CachedUser = { nickname: string; address: string; cosmoId: number };
type Result =
  | { id: number; status: "found"; user: CachedUser }
  | { id: number; status: "missing" }
  | { id: number; status: "error" };

async function fetchOne(accessToken: string, id: number, key: string): Promise<Result> {
  try {
    const profile = await fetchUserProfile(accessToken, id, ARTIST, key);
    if (!profile.nickname) return { id, status: "missing" };
    return {
      id,
      status: "found",
      user: { nickname: profile.nickname, address: profile.address, cosmoId: profile.id },
    };
  } catch (error) {
    if (
      error instanceof FetchError &&
      (error.data as { error?: { code?: string } } | undefined)?.error?.code === "USER_NOT_FOUND"
    ) {
      return { id, status: "missing" };
    }
    console.error(`[discover users] id ${id}: ${String(error)}`);
    return { id, status: "error" };
  }
}

const known = createKnownUsers(
  await db
    .select({
      address: userAddress.address,
      nickname: userAddress.nickname,
      cosmoId: userAddress.cosmoId,
    })
    .from(userAddress),
);
const maxKnown = known.maxId;

console.log(
  `[discover users] ${DRY_RUN ? "DRY RUN — " : ""}${known.size} ids cached, highest ${maxKnown}. ` +
    `Walking from ${FROM}${TO === undefined ? "" : ` to ${TO}`}${FULL ? ", refetching cached ids" : ""}.`,
);

let found = 0;
let missing = 0;
let misses = 0;
let checked = 0;
const failed: number[] = [];
const moved: number[] = [];
const nameHeld: number[] = [];
let pending: CachedUser[] = [];

async function flush() {
  if (pending.length === 0) return;
  if (!DRY_RUN) await cacheUsers(pending);
  pending = [];
}

function done(next: number) {
  if (TO !== undefined) return next > TO;
  return next > maxKnown && misses >= STOP_AFTER_MISSES;
}

let next = FROM;
while (!done(next)) {
  const ids: number[] = [];
  while (ids.length < CONCURRENCY && (TO === undefined || next <= TO)) {
    if (FULL || !known.hasId(next)) ids.push(next);
    next++;
  }
  if (ids.length === 0) break;

  const accessToken = await getToken();
  const results = await Promise.all(ids.map((id) => fetchOne(accessToken, id, COSMO_KEY)));

  for (const result of results) {
    checked++;
    if (result.status === "found") {
      misses = 0;
      const verdict = known.judge(result.user);
      if (verdict !== "write") {
        (verdict === "moved" ? moved : nameHeld).push(result.id);
        continue;
      }
      known.accept(result.user);
      found++;
      pending.push(result.user);
      if (DRY_RUN && found <= 20) {
        console.log(
          `[discover users] ${result.id}: ${result.user.nickname} ${result.user.address}`,
        );
      }
    } else if (result.status === "missing") {
      missing++;
      misses++;
    } else {
      failed.push(result.id);
    }

    if (checked % LOG_EVERY === 0) {
      console.log(
        `[discover users] at id ${result.id} · found ${found} · left alone ${moved.length + nameHeld.length} · missing ${missing} · errors ${failed.length}`,
      );
    }
  }

  if (pending.length >= WRITE_BATCH) await flush();
}

await flush();

console.log(
  `[discover users] Done at id ${next - 1}. Checked ${checked}, ${DRY_RUN ? "would cache" : "cached"} ${found}, ` +
    `missing ${missing}, errors ${failed.length}.`,
);
function list(ids: number[]) {
  return `${ids.slice(0, 50).join(", ")}${ids.length > 50 ? ", …" : ""}`;
}
if (moved.length > 0) {
  console.log(
    `[discover users] ${moved.length} left alone, Cosmo shows another wallet than our row: ${list(moved)}`,
  );
}
if (nameHeld.length > 0) {
  console.log(
    `[discover users] ${nameHeld.length} left alone, their name is on a row with no Cosmo id at another wallet: ${list(nameHeld)}`,
  );
}
if (failed.length > 0) {
  console.log(`[discover users] Failed ids (rerun to retry): ${list(failed)}`);
}
process.exit(0);

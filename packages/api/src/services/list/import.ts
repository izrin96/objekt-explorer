import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import type { List } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { reprintField } from "@repo/lib/reprint";
import { isSerialEstimated, shownSerial } from "@repo/lib/serial";
import { eq, inArray } from "drizzle-orm";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import { type ImportCopy, type ImportFound, planImport } from "../../lib/list-import";
import { refuse } from "../../lib/refuse";
import { unique } from "../../lib/unique";
import type { ImportResult, ImportRow } from "../../schemas/list-import";
import { isReprint } from "../objekt/reprint";
import { anchoredSerialIds } from "../objekt/serial-anchored";
import { insertCopyRows } from "./copy";
import { knownSlugs, ownedCopiesOf, readHandAdded } from "./entries";
import { lockList } from "./lock";
import { touchList } from "./shared";

type ImportList = Pick<List, "id" | "listType" | "isProfileBind" | "profileAddress" | "ratio">;

type DatedCopy = ImportCopy & { mintedAt: string; reprint: boolean };

export async function previewImport(list: ImportList, rows: ImportRow[]) {
  const [found, handAdded] = await Promise.all([readFound(list, rows), readHandAdded(db, list.id)]);
  const plan = planImport(list, rows, found, handAdded);
  return toResult(plan, plan.entries.length);
}

export async function saveImport(list: ImportList, rows: ImportRow[]) {
  const found = await readFound(list, rows);
  const { plan, added } = await db.transaction(async (tx) => {
    if (!(await lockList(tx, list.id))) throw new ORPCError("NOT_FOUND");
    const planned = planImport(list, rows, found, await readHandAdded(tx, list.id));
    return { plan: planned, added: (await insertCopyRows(tx, list.id, planned.entries)).length };
  });
  if (added > 0) await touchList([list.id]);
  return toResult(plan, added);
}

async function readFound(list: ImportList, rows: ImportRow[]): Promise<ImportFound<DatedCopy>> {
  if (list.isProfileBind && !list.profileAddress) {
    refuse("BAD_REQUEST", "list_profile_required", "The list has no Cosmo profile");
  }
  const owner = list.isProfileBind ? list.profileAddress?.toLowerCase() : undefined;
  const tokenIds = unique(rows.flatMap((row) => row.tokenId ?? []));
  const named = unique(rows.flatMap((row) => (row.tokenId === undefined ? (row.slug ?? []) : [])));
  const [slugs, tokens, copies] = await Promise.all([
    knownSlugs(named),
    readTokens(tokenIds),
    owner === undefined ? [] : ownedCopiesOf(owner, named),
  ]);
  return owner === undefined
    ? { bound: false, slugs, slugByToken: new Map(tokens.map(({ id, slug }) => [id, slug])) }
    : { bound: true, slugs, copies: [...copies, ...tokens.filter((t) => t.owner === owner)] };
}

const readTokens = (tokenIds: string[]) =>
  chunkMap(tokenIds, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        id: objekts.id,
        owner: objekts.owner,
        slug: collections.slug,
        serial: objekts.serial,
        mintedAt: objekts.mintedAt,
        reprint: isReprint,
        transferable: objekts.transferable,
      })
      .from(objekts)
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(inArray(objekts.id, batch)),
  );

async function toResult(
  { onListRows, problems, pins }: ReturnType<typeof planImport<DatedCopy>>,
  added: number,
): Promise<ImportResult> {
  const anchored = await anchoredSerialIds(pins.map(({ copy }) => copy.id));
  return {
    added,
    onListRows,
    problems,
    pins: pins.map(({ row, copy }) => ({
      row,
      tokenId: copy.id,
      serial: shownSerial(copy.serial),
      serialEstimated: isSerialEstimated(copy.mintedAt, anchored.has(copy.id)),
      ...reprintField(copy.reprint),
    })),
  };
}

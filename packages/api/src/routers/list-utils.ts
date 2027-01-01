import { ORPCError } from "@orpc/server";
import * as z from "zod";

import { refuse } from "../lib/refuse";
import { authed, pub } from "../orpc";
import { errorResponses } from "../schemas/common/documented";
import {
  canHoldSets,
  editSetInputSchema,
  generateDiscordFormatInputSchema,
  keepSetInputSchema,
  listExportInputSchema,
  makeSetsInputSchema,
  setCountInputSchema,
  setNoteInputSchema,
  setRatioInputSchema,
  setVersionInputSchema,
  setVersionPricesInputSchema,
  takesVersion,
  ungroupSetsInputSchema,
  updateEntryPricesInputSchema,
} from "../schemas/list";
import { takesRatio } from "../schemas/trade-ratio";
import {
  assertTakesPrices,
  setEntryCount,
  setEntryVersion,
  setEntryPrices,
  readCollections,
  setEntryRatio,
  setEntryNote,
} from "../services/list/entries";
import { fetchPartialOwnedListCollections } from "../services/list/entry-view";
import { exportListCsv } from "../services/list/export";
import { findHeldList } from "../services/list/read";
import { ownRuleLines } from "../services/list/rules";
import { editSet, keepSet, makeSets, ungroupSets } from "../services/list/sets";
import { touchList } from "../services/list/shared";
import { setSideAsks, setVersionPrices } from "../services/list/version-asks";
import { refuseOverUserLimit } from "../services/redis";

async function findSetList(
  slug: string,
  userId: string,
  terms?: { price?: number | null; asks?: number | null },
) {
  await refuseOverUserLimit("list-add", userId, 60, 60);
  const list = await findHeldList(slug, userId);
  const wrongTerm = list.listType === "sale" ? terms?.asks : terms?.price;
  if (!canHoldSets(list.listType, list.isProfileBind) || wrongTerm != null) {
    refuse(
      "BAD_REQUEST",
      "list_set_list",
      "Only have and sale lists bound to a profile hold sets, with a price on a sale list or a number on a have list",
    );
  }
  return list;
}

export const listUtils = {
  makeSets: authed.input(makeSetsInputSchema).handler(
    async ({
      input: { slug, sets, price, asks },
      context: {
        session: { user },
      },
    }) => {
      const list = await findSetList(slug, user.id, { price, asks });
      await makeSets(
        list.id,
        sets.map(({ entryIds }) => ({ entryIds, price, asks })),
      );
      await touchList([list.id]);
    },
  ),

  editSet: authed.input(editSetInputSchema).handler(
    async ({
      input: { slug, setId, price, asks },
      context: {
        session: { user },
      },
    }) => {
      const list = await findSetList(slug, user.id, { price, asks });
      await editSet(list.id, setId, { price, asks });
      await touchList([list.id]);
    },
  ),

  ungroupSets: authed.input(ungroupSetsInputSchema).handler(
    async ({
      input: { slug, setIds },
      context: {
        session: { user },
      },
    }) => {
      const list = await findSetList(slug, user.id);
      await ungroupSets(list.id, setIds);
      await touchList([list.id]);
    },
  ),

  keepSet: authed.input(keepSetInputSchema).handler(
    async ({
      input: { slug, setId, expectedLeft, price, asks },
      context: {
        session: { user },
      },
    }) => {
      const list = await findSetList(slug, user.id, { price, asks });
      await keepSet(list, setId, expectedLeft, { price, asks });
      await touchList([list.id]);
    },
  ),

  updateEntryPrices: authed.input(updateEntryPricesInputSchema).handler(
    async ({
      input: { slug, updates, everyCopy },
      context: {
        session: { user },
      },
    }) => {
      if (updates.length === 0) return;

      const list = await findHeldList(slug, user.id);

      assertTakesPrices(list);

      if (everyCopy && takesVersion(list.listType, list.isProfileBind)) {
        await setSideAsks(list.id, updates);
      } else {
        await setEntryPrices(list.id, updates);
      }
    },
  ),

  setVersionPrices: authed.input(setVersionPricesInputSchema).handler(
    async ({
      input: { slug, collectionSlug, original, reprint },
      context: {
        session: { user },
      },
    }) => {
      // it can add a row
      await refuseOverUserLimit("list-add", user.id, 60, 60);
      const list = await findHeldList(slug, user.id);
      if (
        !takesVersion(list.listType, list.isProfileBind) ||
        !(await readCollections([collectionSlug])).versioned.has(collectionSlug)
      ) {
        refuse("BAD_REQUEST", "list_version", "This objekt or list takes no Original or RS");
      }
      await setVersionPrices(list.id, collectionSlug, { original, reprint });
    },
  ),

  /** Not a bump, as `setRatio`. */
  setVersion: authed.input(setVersionInputSchema).handler(
    async ({
      input: { slug, collectionSlugs, ...target },
      context: {
        session: { user },
      },
    }) => {
      // it can add rows
      await refuseOverUserLimit("list-add", user.id, 60, 60);
      const list = await findHeldList(slug, user.id);
      if (list.listType !== "want") {
        refuse("BAD_REQUEST", "list_version", "This objekt or list takes no Original or RS");
      }
      return setEntryVersion(list.id, collectionSlugs, target);
    },
  ),

  /** Not a bump: the write moves `updated_at` only, so the post keeps its place in the feed. */
  setRatio: authed.input(setRatioInputSchema).handler(
    async ({
      input: { slug, entryIds, ratio },
      context: {
        session: { user },
      },
    }) => {
      const list = await findHeldList(slug, user.id);
      if (!takesRatio(list.listType)) {
        refuse("BAD_REQUEST", "list_ratio_list_type", "Only have and want lists take a ratio");
      }
      await setEntryRatio(list.id, entryIds, ratio);
    },
  ),

  /** Not a bump, as `setRatio`. */
  setNote: authed.input(setNoteInputSchema).handler(
    async ({
      input: { slug, entryIds, note },
      context: {
        session: { user },
      },
    }) => {
      const list = await findHeldList(slug, user.id);
      if (list.listType === "sale") {
        refuse("BAD_REQUEST", "list_note_list_type", "A sale list's note is set with its price");
      }
      await setEntryNote(list, entryIds, note);
    },
  ),

  setCount: authed.input(setCountInputSchema).handler(
    async ({
      input: { slug, ...change },
      context: {
        session: { user },
      },
    }) => {
      await refuseOverUserLimit("list-add", user.id, 60, 60);
      const list = await findHeldList(slug, user.id);
      if (list.listType !== "want") {
        refuse("BAD_REQUEST", "list_count_list_type", "Only want lists take a count");
      }
      await setEntryCount(list.id, change);
    },
  ),

  generateDiscordFormat: authed.input(generateDiscordFormatInputSchema).handler(
    async ({
      input: { haveListSlug, wantListSlug },
      context: {
        session: { user },
      },
    }) => {
      const [haveCollections, wantCollections, wantRules] = await Promise.all([
        haveListSlug ? fetchPartialOwnedListCollections(haveListSlug, user.id) : null,
        wantListSlug ? fetchPartialOwnedListCollections(wantListSlug, user.id) : null,
        wantListSlug ? ownRuleLines(wantListSlug, user.id) : [],
      ]);

      return { have: haveCollections ?? [], want: wantCollections ?? [], wantRules };
    },
  ),

  export: pub
    .route({
      method: "GET",
      path: "/lists/{slug}/export",
      tags: ["Lists"],
      summary: "A list's entries as a CSV file",
      spec: errorResponses(400, 404),
    })
    .input(listExportInputSchema)
    .output(z.file().mime("text/csv"))
    .handler(async ({ input: { slug, artist: artists } }) => {
      const exported = await exportListCsv(slug, artists);
      if (!exported) throw new ORPCError("NOT_FOUND");
      return new File([exported.csv], `Export - ${exported.slug}.csv`, { type: "text/csv" });
    }),
};

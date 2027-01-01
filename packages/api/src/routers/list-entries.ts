import { ORPCError } from "@orpc/server";

import { authed, pub } from "../orpc";
import { documented, errorResponses } from "../schemas/common/documented";
import {
  addCandidatesInputSchema,
  addCandidatesOutputSchema,
  addToListInputSchema,
  listEntriesInputSchema,
  listEntriesOutputSchema,
  listPreviewsInputSchema,
  listPreviewsOutputSchema,
  profileListsInputSchema,
  profileListsOutputSchema,
  dropReceivedInputSchema,
  removeObjektsFromListInputSchema,
} from "../schemas/list";
import { importEntriesInputSchema, importEntriesOutputSchema } from "../schemas/list-import";
import { addCandidates } from "../services/list/add-candidates";
import { addEntries, assertTakesPrices, removeEntries } from "../services/list/entries";
import { buildListEntries } from "../services/list/entry-view";
import { previewImport, saveImport } from "../services/list/import";
import {
  fetchListPreviews,
  fetchListWithEntries,
  fetchProfileLists,
  fetchProfilePreviews,
  findHeldList,
  findOwnedList,
} from "../services/list/read";
import { dropReceived } from "../services/list/received";
import { fetchListSets } from "../services/list/sets";
import { touchList } from "../services/list/shared";
import { findTrade } from "../services/offer/trades";
import { refuseOverUserLimit } from "../services/redis";

const limitImports = (userId: string) => refuseOverUserLimit("list-import", userId, 60, 60);

export const listEntriesRouter = {
  listEntries: pub
    .route({
      method: "GET",
      path: "/lists/{slug}/entries",
      tags: ["Lists"],
      summary: "A list's objekts, with their price and note",
      spec: errorResponses(400, 404),
    })
    .input(listEntriesInputSchema)
    .output(documented(listEntriesOutputSchema))
    .handler(async ({ input: { slug, address, artist: artists } }) => {
      const result = await fetchListWithEntries(
        address === undefined ? { slug } : { profileSlug: slug, profileAddress: address },
      );

      if (!result) throw new ORPCError("NOT_FOUND");

      const sets = await fetchListSets({
        setIds: result.entries.flatMap((entry) => entry.bundleId ?? []),
      });
      return buildListEntries(result.entries, result.isProfileBind, {
        artists,
        hideSerial: result.hideSerial,
        sets,
      });
    }),

  /** A slug is the list's address, so it reveals no more than opening the list would. */
  listPreviews: pub
    .route({
      method: "GET",
      path: "/lists/previews",
      tags: ["Lists"],
      summary: "Several lists' entry counts and latest artworks, by slug",
      spec: errorResponses(400),
    })
    .input(listPreviewsInputSchema)
    .output(documented(listPreviewsOutputSchema))
    .handler(({ input: { slugs } }) => fetchListPreviews(slugs)),

  profileLists: pub
    .route({
      method: "GET",
      path: "/profiles/{address}/lists",
      tags: ["Profiles"],
      summary: "A profile's lists",
      spec: errorResponses(400),
    })
    .input(profileListsInputSchema)
    .output(documented(profileListsOutputSchema))
    .handler(({ input }) => fetchProfileLists(input.address)),

  /** The site's own read: the Lists tab asks for it beside `profileLists`, which has the slugs. */
  profilePreviews: pub
    .input(profileListsInputSchema)
    .handler(({ input }) => fetchProfilePreviews(input.address)),

  addCandidates: authed
    .input(addCandidatesInputSchema)
    .output(addCandidatesOutputSchema)
    .handler(async ({ input, context: { session } }) => {
      await refuseOverUserLimit("list-add-candidates", session.user.id, 120, 60);
      return addCandidates(session.user.id, input);
    }),

  addToList: authed.input(addToListInputSchema).handler(
    async ({
      input: { slug, skipDups, topUp, from, price, isQyop, note },
      context: {
        session: { user },
      },
    }) => {
      await refuseOverUserLimit("list-add", user.id, 60, 60);
      const list = await findHeldList(slug, user.id);
      const trimmed = note?.trim() || null;
      const priced = isQyop === true || price != null || trimmed !== null;
      if (priced) assertTakesPrices(list);
      const {
        rows,
        skipped,
        unowned,
        untransferable,
        overLimit,
        turned = 0,
      } = await addEntries(
        list,
        from,
        skipDups,
        priced
          ? {
              price: isQyop === true || !price ? null : price,
              isQyop: isQyop === true,
              note: trimmed,
            }
          : undefined,
        topUp,
      );

      const entries =
        rows.length === 0
          ? []
          : await buildListEntries(rows, list.isProfileBind, { hideSerial: list.hideSerial });

      return { entries, skipped, unowned, untransferable, overLimit, turned };
    },
  ),

  importPreview: authed
    .input(importEntriesInputSchema)
    .output(importEntriesOutputSchema)
    .handler(async ({ input: { slug, rows, reprices }, context: { session } }) => {
      await limitImports(session.user.id);
      return previewImport(await findHeldList(slug, session.user.id), rows, reprices === true);
    }),

  importEntries: authed
    .input(importEntriesInputSchema)
    .output(importEntriesOutputSchema)
    .handler(async ({ input: { slug, rows, reprices }, context: { session } }) => {
      await limitImports(session.user.id);
      return saveImport(await findHeldList(slug, session.user.id), rows, reprices === true);
    }),

  removeObjektsFromList: authed.input(removeObjektsFromListInputSchema).handler(
    async ({
      input: { slug, entryIds },
      context: {
        session: { user },
      },
    }) => {
      const list = await findOwnedList(slug, user.id);

      if (entryIds.length === 0) return { removed: 0 };

      const rows = await removeEntries(list.id, entryIds);

      return { removed: rows.length };
    },
  ),

  dropReceived: authed.input(dropReceivedInputSchema).handler(
    async ({
      input: { slug, ...received },
      context: {
        session: { user },
      },
    }) => {
      const [list] = await Promise.all([
        findOwnedList(slug, user.id),
        received.tradeId === undefined ? null : findTrade(received.tradeId, user.id),
      ]);
      if (list.listType !== "want") throw new ORPCError("NOT_FOUND");

      const result = await dropReceived(user.id, list.id, received);
      if (result.removed > 0 || received.always) await touchList([list.id]);

      return result;
    },
  ),
};

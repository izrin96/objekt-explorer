import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { lists, tradePost } from "@repo/db/schema";
import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";

import { refuse } from "../../lib/refuse";
import { draftItemIds } from "../../lib/trade-drafts";
import { postRowOf } from "../../lib/trade-post-rows";
import { postLabelSql } from "../../lib/trade-sql";
import type { TradePostRefusal } from "../../schemas/trade";
import {
  membersOf,
  planPost,
  type PostChoice,
  postHolding,
  postsOf,
} from "../../schemas/trade-post";
import { lockPosts, lockTradeLists, touchList, writePosts } from "../list/shared";
import { bumpTradeVersions } from "../moderation/safety-cache";
import { draftGroupOf } from "./draft-group";

const REFUSAL_MESSAGE: Record<TradePostRefusal, string> = {
  trade_post_list_in_post: "That list is already in another post on Trade",
  trade_post_list_paired: "That list is paired with another list; unpair them to use it here",
  trade_post_needs_profile: "Have and sale lists need a Cosmo profile to go on Trade",
  trade_post_wrong_type: "That list can't be used for this kind of post",
  trade_post_empty: "Pick a list for this post",
  // kept for open tabs; no longer thrown
  trade_post_not_post_only: "Delete post is for posts made without lists",
};

/**
 * Saves a post's lists, pairing, Open to and Trade state in one transaction. A post's post-only
 * lists are then named by its label, take the description, and the ones the edit drops are
 * deleted (design.md 6c). A sent `name` goes on the post's row; an absent one keeps it, as an
 * absent `openToOffers` keeps the row's Want item.
 */
export async function savePost(
  userId: string,
  {
    description,
    name,
    openToOffers,
    ...choice
  }: PostChoice & { description?: string | null; name?: string | null; openToOffers?: boolean },
) {
  const changed = await db.transaction(async (tx) => {
    const locked = await lockPosts(tx, userId);
    const plan = planPost(locked.lists, choice);
    if (!plan.ok) {
      if (plan.reason === "not_found") throw new ORPCError("NOT_FOUND");
      refuse("BAD_REQUEST", plan.reason, REFUSAL_MESSAGE[plan.reason], {
        slug: plan.slug ?? null,
        partner: plan.partner ?? null,
      });
    }

    const touched = new Set<number>();

    // a want list's own Open to: its values off Trade and the composer's start
    for (const { id, flags } of plan.on) {
      if (flags) await tx.update(lists).set(flags).where(eq(lists.id, id));
      touched.add(id);
    }

    if (plan.saleSwaps) {
      await tx
        .update(lists)
        .set({ takesSwaps: plan.saleSwaps.takesSwaps })
        .where(eq(lists.id, plan.saleSwaps.id));
      touched.add(plan.saleSwaps.id);
    }
    for (const id of plan.off) touched.add(id);

    const postOnly = new Set(locked.lists.filter((list) => list.postOnly).map((list) => list.id));
    // removed in the same plan, so a dropped side never gets a row (and a post number) of its own
    const dropped = plan.off.filter((id) => postOnly.has(id));

    const row = plan.replaced === null ? null : postRowOf(locked.current.rows, plan.replaced);
    const edited = locked.current.rows.find((entry) => entry.id === row);
    // a shelf list the edited post stops following goes back to the shelf with no row of its own
    const freed = plan.off.filter(
      (id) => !postOnly.has(id) && (edited?.leadListId === id || edited?.wantListId === id),
    );
    const relinked = await writePosts(tx, userId, locked, {
      removed: dropped,
      freed,
      pair: plan.link,
      unpair: plan.unlink,
      post: row === null ? null : { row, lead: plan.lead },
      sides: [
        ...plan.on.map(({ id, flags }) => ({
          listId: id,
          on: true,
          ...flags,
          ...(plan.saleSwaps?.id === id ? { takesSwaps: plan.saleSwaps.takesSwaps } : {}),
          // the planner reads it only from the intent of the list leading a row after the write
          ...(id === plan.lead && openToOffers !== undefined ? { openToOffers } : {}),
        })),
        ...plan.off.map((id) => ({ listId: id, on: false })),
      ],
    });
    for (const id of relinked) touched.add(id);

    const onIds = plan.on.map(({ id }) => id).filter((id) => postOnly.has(id));
    if (onIds.length > 0) {
      const label = postLabelSql("tp");
      // only where it differs, so a re-post leaves the lists alone
      await tx.execute(sql`
        UPDATE ${lists} SET name = ${label}
        FROM ${tradePost} tp
        WHERE tp.user_id = ${userId}
          AND ${lists.id} IN (tp.lead_list_id, tp.want_list_id)
          AND ${lists.id} = ANY(${sql.param(onIds)}::int[])
          AND ${lists.name} IS DISTINCT FROM ${label}
      `);
    }

    // the planner takes the item from the lead's own intent, and a lead kept as its picked want
    // list's partner has none, so the row is written here for that case
    const leadPlanned = plan.on.some(({ id }) => id === plan.lead);
    const openUnwritten = leadPlanned ? undefined : openToOffers;
    const [post] =
      description !== undefined || name !== undefined || openUnwritten !== undefined
        ? await tx
            .select({ id: tradePost.id, wantListId: tradePost.wantListId })
            .from(tradePost)
            .where(eq(tradePost.leadListId, plan.lead))
            .orderBy(asc(tradePost.id))
            .limit(1)
        : [];
    if (openUnwritten !== undefined && post) {
      await tx
        .update(tradePost)
        .set({ openToOffers: openUnwritten })
        .where(and(eq(tradePost.id, post.id), ne(tradePost.openToOffers, openUnwritten)));
    }
    if (name !== undefined && post) {
      await tx
        .update(tradePost)
        .set({ name })
        .where(and(eq(tradePost.id, post.id), sql`${tradePost.name} IS DISTINCT FROM ${name}`));
    }

    if (description !== undefined) {
      if (postOnly.has(plan.lead)) {
        await tx.update(lists).set({ description }).where(eq(lists.id, plan.lead));
      }
      // the post shows one description
      if (post?.wantListId != null && postOnly.has(post.wantListId)) {
        await tx.update(lists).set({ description: null }).where(eq(lists.id, post.wantListId));
      }
    }

    const oldLead = locked.current.rows.find((entry) => entry.id === row)?.leadListId;
    if (
      description === undefined &&
      oldLead !== undefined &&
      oldLead !== plan.lead &&
      postOnly.has(plan.lead) &&
      postOnly.has(oldLead)
    ) {
      // the lead changed (Swap to Buy): the post keeps the text its old lead held
      await tx.execute(sql`
        UPDATE ${lists} SET description = old.description
        FROM ${lists} old
        WHERE ${lists.id} = ${plan.lead} AND old.id = ${oldLead}
      `);
    }

    if (dropped.length > 0) {
      // a dropped post-only list left in no row would read as a draft
      await tx.delete(lists).where(inArray(lists.id, dropped));
      for (const id of dropped) touched.delete(id);
    }
    return [...touched];
  });
  await touchList(changed);
}

/**
 * One post's Want item "Open to other offers". Under `lockTradeLists`, as every row writer, so it
 * never waits on a row `writePosts` holds; NOT_FOUND for a row that is gone or another user's.
 */
export async function setOpenToOffers(userId: string, postId: number, openToOffers: boolean) {
  const changed = await db.transaction(async (tx) => {
    await lockTradeLists(tx, userId);
    return tx
      .update(tradePost)
      .set({ openToOffers })
      .where(and(eq(tradePost.id, postId), eq(tradePost.userId, userId)))
      .returning({ id: tradePost.id });
  });
  if (changed.length === 0) throw new ORPCError("NOT_FOUND");
  await bumpTradeVersions([userId]);
}

/** Takes every list of the post off Trade; a pair stays paired, so posting it again brings it back. */
export async function takeDownPost(userId: string, slug: string) {
  const changed = await db.transaction(async (tx) => {
    const locked = await lockPosts(tx, userId);
    const list = locked.lists.find((entry) => entry.slug === slug);
    const post = list ? postHolding(postsOf(locked.lists), list.id) : null;
    if (!post) throw new ORPCError("NOT_FOUND");
    const ids = membersOf(post).map((member) => member.id);
    const row = postRowOf(locked.current.rows, post.anchor.id);
    const relinked = await writePosts(tx, userId, locked, {
      post: row === null ? null : { row },
      sides: ids.map((id) => ({ listId: id, on: false })),
    });
    return [...new Set([...ids, ...relinked])];
  });
  await touchList(changed);
}

/**
 * Deletes any post, named by any of its lists: its row ends (`PostChange.ended`), its post-only
 * lists are deleted, and the lists it follows stay the owner's, off Trade and unpaired. A post-only
 * list in no row names its draft item instead (a draft group's lists of its `created_at` in no
 * row, less the ones another item shows); a shelf list in no row is NOT_FOUND. Takes the locks
 * `deleteList` does: the lists, the rows, the hides, then the delete. `trade_post_not_post_only`
 * stays in the refusals for open tabs, never thrown.
 */
export async function deletePost(userId: string, slug: string) {
  const relinked = await db.transaction(async (tx) => {
    const locked = await lockPosts(tx, userId);
    const list = locked.lists.find((entry) => entry.slug === slug);
    if (!list) throw new ORPCError("NOT_FOUND");

    const rowId = postRowOf(locked.current.rows, list.id);
    const row = locked.current.rows.find((entry) => entry.id === rowId);
    if (row) {
      const byId = new Map(locked.lists.map((entry) => [entry.id, entry]));
      const ids = [row.leadListId, ...(row.wantListId === null ? [] : [row.wantListId])];
      const own = ids.filter((id) => byId.get(id)?.postOnly);
      const followed = ids.filter((id) => !byId.get(id)?.postOnly);
      const unpaired = await writePosts(tx, userId, locked, {
        removed: own,
        ended: row.id,
        sides: followed.map((id) => ({ listId: id, on: false })),
      });
      if (own.length > 0) await tx.delete(lists).where(inArray(lists.id, own));
      // a followed list left Trade, which `touchList` must see even with its pairing unchanged
      return [...new Set([...unpaired, ...followed])].filter((id) => !own.includes(id));
    }

    if (!list.postOnly) throw new ORPCError("NOT_FOUND");
    const group = await draftGroupOf(tx, userId, list.id);
    const ids = draftItemIds(group, slug);
    if (ids.length === 0) throw new ORPCError("NOT_FOUND");
    const unpaired = await writePosts(tx, userId, locked, { removed: ids });
    await tx.delete(lists).where(inArray(lists.id, ids));
    return unpaired;
  });
  if (relinked.length > 0) await touchList(relinked);
  else await bumpTradeVersions([userId]);
}

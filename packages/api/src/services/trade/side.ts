import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { eq } from "drizzle-orm";
import type * as z from "zod";

import { flagsOf } from "../../schemas/open-to";
import type { startSideInputSchema } from "../../schemas/trade";
import { prepareList, writeList } from "../list/create";
import { lockPosts, touchList } from "../list/shared";
import { draftGroupOf } from "./draft-group";

type StartSideInput = z.infer<typeof startSideInputSchema>;

/**
 * Makes the post-only list behind a composer side, or returns the draft's existing list of that
 * role when `with` names a list of the draft (design.md 6a, 6b). `with`'s list gives the new one
 * its `created_at`, which is what groups a draft's lists; a double click or a second tab finds the
 * list the first made. No `trade_post` row is written: an off-Trade list with no partner plans
 * none.
 */
export async function startSide(userId: string, input: StartSideInput) {
  const { role, with: withSlug, openTo, ...rest } = input;
  // outside the transaction: these checks use the pool
  const prepared = await prepareList(
    {
      ...rest,
      listType: role,
      isProfileBind: role !== "want",
      profileAddress: role === "want" ? null : rest.profileAddress,
      discoverable: false,
      linkedListId: null,
      description: null,
      ...flagsOf(openTo),
      postOnly: true,
    },
    userId,
  );

  const made = await db.transaction(async (tx) => {
    const locked = await lockPosts(tx, userId);
    let createdAt: string | undefined;
    if (withSlug !== undefined) {
      const anchor = locked.lists.find((list) => list.slug === withSlug);
      if (!anchor) throw new ORPCError("NOT_FOUND");
      const [existing] = await draftGroupOf(tx, userId, anchor.id, role);
      if (existing) return { slug: existing.slug, changed: [] };
      const [found] = await tx
        .select({ createdAt: lists.createdAt })
        .from(lists)
        .where(eq(lists.id, anchor.id));
      if (!found) throw new ORPCError("NOT_FOUND");
      createdAt = found.createdAt;
    }

    const { slug, changed } = await writeList(
      tx,
      { ...prepared, input: { ...prepared.input, createdAt } },
      locked,
    );
    return { slug, changed };
  });
  if (made.changed.length > 0) await touchList(made.changed);
  return { slug: made.slug };
}

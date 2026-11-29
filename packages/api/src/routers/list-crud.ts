import { refuse } from "../lib/refuse";
import { authed, pub } from "../orpc";
import { documented } from "../schemas/common/documented";
import {
  copyIntoInputSchema,
  copyIntoOutputSchema,
  copyListInputSchema,
  copyListOutputSchema,
  copyPreviewInputSchema,
  copyPreviewOutputSchema,
  createListInputSchema,
  editListInputSchema,
  findPublicOutputSchema,
  listSlugInputSchema,
  slugPreviewInputSchema,
  slugPreviewOutputSchema,
} from "../schemas/list";
import { planCopy, planCopyInto, writeCopy, writeCopyInto } from "../services/list/copy";
import { createList, generateProfileSlug, prepareList } from "../services/list/create";
import { deleteList, editList } from "../services/list/edit";
import { fetchList, findHeldList, findOwnedList } from "../services/list/read";
import { limitListWrites, touchList } from "../services/list/shared";
import { refuseOverUserLimit } from "../services/redis";

export const listCrud = {
  find: authed
    .input(listSlugInputSchema)
    .handler(async ({ input: { slug }, context: { session } }) => {
      return findOwnedList(slug, session.user.id);
    }),

  findPublic: pub
    .route({
      method: "GET",
      path: "/lists/{slug}",
      tags: ["Lists"],
      summary: "A list's name, type and owner; null when no list has the slug",
    })
    .input(listSlugInputSchema)
    .output(documented(findPublicOutputSchema))
    .handler(async ({ input: { slug } }) => {
      return fetchList({ slug });
    }),

  create: authed.input(createListInputSchema).handler(
    async ({
      input,
      context: {
        session: { user },
      },
    }) => {
      await limitListWrites(user.id);
      const prepared = await prepareList(input, user.id);
      const { slug, changed } = await createList(prepared);
      await touchList(changed);
      // the create dialog offers Post it on the new list
      return { slug };
    },
  ),

  copy: authed
    .input(copyListInputSchema)
    .output(copyListOutputSchema)
    .handler(
      async ({
        input: { sourceSlug, ...input },
        context: {
          session: { user },
        },
      }) => {
        await limitListWrites(user.id);
        const source = await findOwnedList(sourceSlug, user.id);
        // allSettled keeps the new list's refusals ahead of the plan's
        const [prepared, plan] = await Promise.allSettled([
          prepareList({ ...input, gridColumns: source.gridColumns }, user.id),
          planCopy(source, input, user.id),
        ]);
        if (prepared.status === "rejected") throw prepared.reason;
        if (plan.status === "rejected") throw plan.reason;
        const { rows, carried, leftOut, unit } = plan.value;

        const { slug, changed } = await writeCopy(source, input.listType, prepared.value, rows);
        await touchList(changed);

        return { slug, carried, leftOut, unit };
      },
    ),

  copyPreview: authed
    .input(copyPreviewInputSchema)
    .output(copyPreviewOutputSchema)
    .handler(
      async ({
        input: { sourceSlug, ...target },
        context: {
          session: { user },
        },
      }) => {
        const source = await findOwnedList(sourceSlug, user.id);
        const { carried, leftOut, unit } = await planCopy(source, target, user.id);
        return { carried, leftOut, unit };
      },
    ),

  copyInto: authed
    .input(copyIntoInputSchema)
    .output(copyIntoOutputSchema)
    .handler(
      async ({
        input: { slug, sourceSlug },
        context: {
          session: { user },
        },
      }) => {
        if (slug === sourceSlug) {
          refuse("BAD_REQUEST", "list_copy_same", "A list can't be copied into itself");
        }
        await limitListWrites(user.id);
        // allSettled keeps the target's refusal ahead of the source's
        const [target, source] = await Promise.allSettled([
          findHeldList(slug, user.id),
          findOwnedList(sourceSlug, user.id),
        ]);
        if (target.status === "rejected") throw target.reason;
        if (source.status === "rejected") throw source.reason;
        const { rows, ...counts } = await planCopyInto(target.value, source.value, user.id);
        await writeCopyInto(target.value, source.value, rows);
        await touchList([target.value.id]);
        return counts;
      },
    ),

  copyIntoPreview: authed
    .input(copyIntoInputSchema)
    .output(copyIntoOutputSchema)
    .handler(
      async ({
        input: { slug, sourceSlug },
        context: {
          session: { user },
        },
      }) => {
        if (slug === sourceSlug) {
          refuse("BAD_REQUEST", "list_copy_same", "A list can't be copied into itself");
        }
        const [target, source] = await Promise.allSettled([
          findHeldList(slug, user.id),
          findOwnedList(sourceSlug, user.id),
        ]);
        if (target.status === "rejected") throw target.reason;
        if (source.status === "rejected") throw source.reason;
        const { rows: _rows, ...counts } = await planCopyInto(target.value, source.value, user.id);
        return counts;
      },
    ),

  edit: authed
    .input(editListInputSchema)
    .handler(({ input, context: { session } }) => editList(session.user.id, input)),

  slugPreview: authed
    .input(slugPreviewInputSchema)
    .output(slugPreviewOutputSchema)
    .handler(
      async ({
        input: { slug, name },
        context: {
          session: { user },
        },
      }) => {
        await refuseOverUserLimit("list-slug-preview", user.id, 60, 60);
        const list = await findOwnedList(slug, user.id);
        if (!list.profileAddress) {
          refuse("BAD_REQUEST", "list_profile_required", "The list is not filed under a profile");
        }
        // the call list.edit makes, so the preview carries the "-<counter>" a taken slug gets
        const profileSlug = await generateProfileSlug(
          name,
          list.slug,
          list.profileAddress.toLowerCase(),
          list.id,
        );
        return { profileSlug };
      },
    ),

  delete: authed
    .input(listSlugInputSchema)
    .handler(({ input: { slug }, context: { session } }) => deleteList(session.user.id, slug)),
};

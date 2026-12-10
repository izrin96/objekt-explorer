import type { Outputs } from "@repo/api";
import { startForPost } from "@repo/api/schemas/trade-post";
import {
  type InfiniteData,
  type Query,
  type QueryClient,
  matchQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";

import { toastManager } from "@/components/ui/toast";
import { LIST_QUERY_KEY } from "@/features/list/queries";
import { currentUserOptions } from "@/features/user/queries";
import { addActionToast } from "@/lib/action-toast";
import { copyWithToast } from "@/lib/clipboard";
import { formatCount } from "@/lib/number";
import { orpc } from "@/lib/orpc";
import { isRefusalError, refusalText } from "@/lib/refusal";
import { siteOrigin } from "@/lib/site-origin";
import { m } from "@/paraglide/messages";

import { postInput } from "./composer-choice";
import { usePlanLists } from "./post-plan";

export function useCopyTradeLink() {
  const router = useRouter();

  return async ({ handle, slug }: { handle: string; slug?: string }) => {
    const { href } =
      slug === undefined
        ? router.buildLocation({ to: "/trade/@{$handle}", params: { handle } })
        : router.buildLocation({ to: "/trade/@{$handle}/$slug", params: { handle, slug } });
    const url = new URL(href, siteOrigin()).toString();
    await copyWithToast(url, { title: m.list_share_copied(), description: url });
  };
}

function useTradeInvalidation() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: orpc.trade.key() });
}

type PeoplePage = Outputs["trade"]["people"];

function without(page: PeoplePage, userId: string): PeoplePage {
  return { ...page, people: page.people.filter((person) => person.userId !== userId) };
}

function useHidePartner() {
  const queryClient = useQueryClient();
  const invalidate = useTradeInvalidation();

  return useMutation(
    orpc.trade.hidePartner.mutationOptions({
      onMutate: async ({ userId }) => {
        const key = orpc.trade.people.key();
        await queryClient.cancelQueries({ queryKey: key });
        queryClient.setQueriesData<InfiniteData<PeoplePage>>({ queryKey: key }, (data) =>
          data ? { ...data, pages: data.pages.map((page) => without(page, userId)) } : data,
        );
      },
      onSuccess: async () => {
        const people = orpc.trade.people.key();
        await queryClient.invalidateQueries({ queryKey: people, refetchType: "none" });
        await queryClient.refetchQueries({
          queryKey: people,
          type: "active",
          predicate: (query) => query.state.data === undefined,
        });
        await queryClient.invalidateQueries({
          queryKey: orpc.trade.key(),
          predicate: (query) => !matchQuery({ queryKey: people }, query),
        });
      },
      onError: () => {
        void invalidate();
        toastManager.add({ type: "error", title: m.trade_hide_error() });
      },
    }),
  );
}

export function useHideWithUndo() {
  const hide = useHidePartner();
  const unhide = useUnhidePartner();

  // not `mutate`'s callbacks: hiding drops the row that calls this, and an unmounted observer skips them
  return (userId: string, name: string, onHidden?: () => void) =>
    void hide.mutateAsync({ userId }).then(
      () => {
        addActionToast(
          { type: "success", title: m.trade_hide_success({ name }) },
          { label: m.common_actions_undo(), onClick: () => unhide.mutate({ userId }) },
        );
        onHidden?.();
      },
      () => {},
    );
}

export function useUnhidePartner() {
  const invalidate = useTradeInvalidation();

  return useMutation(
    orpc.trade.unhidePartner.mutationOptions({
      onSuccess: () => invalidate(),
      onError: () => {
        toastManager.add({ type: "error", title: m.trade_unhide_error() });
      },
    }),
  );
}

function readsOnePerson(query: Query) {
  const [, options] = query.queryKey as [unknown, { input?: { person?: string } } | undefined];
  return Boolean(options?.input?.person);
}

function withoutPost(page: PeoplePage, postId: number): PeoplePage {
  return {
    ...page,
    people: page.people.flatMap((person) => {
      const posts = person.posts.filter((post) => post.id !== postId);
      if (posts.length === person.posts.length) return [person];
      return posts.length > 0 ? [{ ...person, posts }] : [];
    }),
  };
}

function markHidden(page: PeoplePage, postId: number, hidden: boolean): PeoplePage {
  return {
    ...page,
    people: page.people.map((person) => ({
      ...person,
      posts: person.posts.map((post) => (post.id === postId ? { ...post, hidden } : post)),
    })),
  };
}

async function showHidden(queryClient: QueryClient, postId: number, hidden: boolean) {
  const key = orpc.trade.people.key();
  await queryClient.cancelQueries({ queryKey: key });
  const update = (change: (page: PeoplePage) => PeoplePage) => (data?: InfiniteData<PeoplePage>) =>
    data ? { ...data, pages: data.pages.map(change) } : data;
  queryClient.setQueriesData<InfiniteData<PeoplePage>>(
    { queryKey: key, predicate: readsOnePerson },
    update((page) => markHidden(page, postId, hidden)),
  );
  if (hidden) {
    queryClient.setQueriesData<InfiniteData<PeoplePage>>(
      { queryKey: key, predicate: (query) => !readsOnePerson(query) },
      update((page) => withoutPost(page, postId)),
    );
  }
}

function useHidePost() {
  const queryClient = useQueryClient();
  const invalidate = useTradeInvalidation();

  return useMutation(
    orpc.trade.hidePost.mutationOptions({
      onMutate: ({ postId }) =>
        postId === undefined ? undefined : showHidden(queryClient, postId, true),
      onSuccess: async () => {
        const people = orpc.trade.people.key();
        await queryClient.invalidateQueries({ queryKey: people, refetchType: "none" });
        await queryClient.refetchQueries({
          queryKey: people,
          type: "active",
          predicate: (query) => query.state.data === undefined,
        });
        await queryClient.invalidateQueries({
          queryKey: orpc.trade.key(),
          predicate: (query) => !matchQuery({ queryKey: people }, query),
        });
      },
      onError: () => {
        void invalidate();
        toastManager.add({ type: "error", title: m.trade_post_hide_error() });
      },
    }),
  );
}

export type HidePostRef = { postId: number };

export function useHidePostWithUndo() {
  const hide = useHidePost();
  const unhide = useUnhidePost();

  // not `mutate`'s callbacks: hiding can drop the post that calls this, and an unmounted observer skips them
  return (post: HidePostRef) =>
    void hide.mutateAsync(post).then(
      () => {
        addActionToast(
          { type: "success", title: m.trade_post_hide_success() },
          { label: m.common_actions_undo(), onClick: () => unhide.mutate(post) },
        );
      },
      () => {},
    );
}

export function useUnhidePost() {
  const queryClient = useQueryClient();
  const invalidate = useTradeInvalidation();

  return useMutation(
    orpc.trade.unhidePost.mutationOptions({
      onMutate: ({ postId }) =>
        postId === undefined ? undefined : showHidden(queryClient, postId, false),
      onSuccess: () => invalidate(),
      onError: () => {
        void invalidate();
        toastManager.add({ type: "error", title: m.trade_post_unhide_error() });
      },
    }),
  );
}

export function useBumpPost() {
  const invalidate = useTradeInvalidation();

  return useMutation(
    orpc.trade.bump.mutationOptions({
      onSuccess: () => toastManager.add({ type: "success", title: m.trade_bump_success() }),
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: isRefusalError(error) ? refusalText(error) : m.trade_bump_error(),
        });
      },
      onSettled: () => invalidate(),
    }),
  );
}

function usePostInvalidation() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: currentUserOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: LIST_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: orpc.list.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.trade.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.market.key() }),
    ]);
}

export function useStartSide() {
  const invalidate = usePostInvalidation();

  return useMutation(
    orpc.trade.startSide.mutationOptions({
      onSuccess: () => invalidate(),
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.trade_composer_start_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useCopyInto() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.list.copyInto.mutationOptions({
      onSuccess: async ({ carried, leftOut, skipped, unit }, { slug }) => {
        const counts = {
          carried: formatCount(carried),
          leftOut: formatCount(leftOut),
          skipped: formatCount(skipped),
        };
        toastManager.add({
          type: "success",
          title:
            unit === "copies"
              ? m.trade_composer_copy_into_success_copies(counts)
              : m.trade_composer_copy_into_success_collections(counts),
        });
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: orpc.list.listEntries.key({ input: { slug } }),
          }),
          queryClient.invalidateQueries({ queryKey: orpc.list.key() }),
          queryClient.invalidateQueries({ queryKey: orpc.trade.key() }),
        ]);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.trade_composer_copy_into_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useDropSide() {
  const invalidate = usePostInvalidation();

  return useMutation(
    orpc.list.delete.mutationOptions({
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_delete_error(),
          description: refusalText(error),
        });
      },
      onSettled: () => invalidate(),
    }),
  );
}

export function useDeletePost() {
  const invalidate = usePostInvalidation();

  return useMutation(
    orpc.trade.deletePost.mutationOptions({
      onSuccess: () => toastManager.add({ type: "success", title: m.trade_delete_post_success() }),
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.trade_delete_post_error(),
          description: isRefusalError(error) ? refusalText(error) : undefined,
        });
      },
      onSettled: () => invalidate(),
    }),
  );
}

export function useSavePost() {
  const invalidate = usePostInvalidation();

  return useMutation(
    orpc.trade.savePost.mutationOptions({
      onSuccess: (_, input) =>
        toastManager.add({
          type: "success",
          title: input.replaces ? m.trade_composer_saved() : m.trade_composer_posted(),
        }),
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.trade_composer_error(),
          description: isRefusalError(error) ? refusalText(error) : undefined,
        });
      },
      onSettled: () => invalidate(),
    }),
  );
}

export function useTakeDownPost() {
  const invalidate = usePostInvalidation();
  const lists = usePlanLists();
  const save = useSavePost();
  const takeDown = useMutation(
    orpc.trade.takeDownPost.mutationOptions({
      onError: () => toastManager.add({ type: "error", title: m.trade_take_off_error() }),
      onSettled: () => invalidate(),
    }),
  );

  return {
    isPending: takeDown.isPending,
    // not `mutate`'s callbacks: the row that calls this leaves Your posts, and an unmounted observer skips them
    takeDown: (slug: string) => {
      const start = startForPost(lists, slug);
      return takeDown.mutateAsync({ slug }).then(
        () => {
          const title = m.trade_take_off_success();
          const { kind } = start;
          if (!kind) {
            toastManager.add({ type: "success", title });
            return true;
          }
          addActionToast(
            { type: "success", title },
            {
              label: m.common_actions_undo(),
              onClick: () => save.mutate(postInput({ ...start, kind }, null)),
            },
          );
          return true;
        },
        () => false,
      );
    },
  };
}

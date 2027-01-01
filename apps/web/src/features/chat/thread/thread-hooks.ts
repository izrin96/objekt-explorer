import type { ChatMessage } from "@repo/api/schemas/chat";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type RefObject, useEffect, useRef, useState } from "react";

import { toastManager } from "@/components/ui/toast";
import {
  catchUpIfBehind,
  fetchNewer,
  invalidateChatLists,
  threadOptions,
} from "@/features/chat/queries";
import { type ThreadData, threadMessages } from "@/features/chat/thread-cache";
import { useMountedRef } from "@/hooks/use-mounted-ref";
import { orpc } from "@/lib/orpc";
import { m } from "@/paraglide/messages";
import { useUserSocketLive } from "@/stores/user-socket";

import { muteWait } from "./thread-view";

const CATCH_UP_MS = 10_000;

export function useMuteEnd(id: number, until: string | null) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const wait = muteWait(until, Date.now());
    if (wait === null) return;
    const timer = setTimeout(() => {
      if (wait.refresh) void fetchNewer(queryClient, id);
      else setStep((value) => value + 1);
    }, wait.ms);
    return () => clearTimeout(timer);
  }, [id, until, step, queryClient]);
}

const STICK_PX = 96;

export const nearEnd = (el: HTMLElement) =>
  el.scrollHeight - el.scrollTop - el.clientHeight < STICK_PX;

export function useMarkRead(
  id: number,
  newestIncoming: number | undefined,
  lastReadMessageId: number | null,
  atBottom: boolean,
  scroller: RefObject<HTMLElement | null>,
) {
  const queryClient = useQueryClient();
  const { mutate } = useMutation(
    orpc.chat.markRead.mutationOptions({ onSuccess: () => invalidateChatLists(queryClient) }),
  );
  const marked = useRef(0);
  const upTo = newestIncoming ?? 0;

  useEffect(() => {
    if (!atBottom || upTo <= Math.max(marked.current, lastReadMessageId ?? 0)) return;
    const mark = () => {
      if (document.hidden || !document.hasFocus() || upTo <= marked.current) return;
      if (scroller.current && !nearEnd(scroller.current)) return;
      const previous = marked.current;
      marked.current = upTo;
      mutate(
        { id, upTo },
        {
          onError: () => {
            if (marked.current === upTo) marked.current = previous;
          },
        },
      );
    };
    mark();
    document.addEventListener("visibilitychange", mark);
    window.addEventListener("focus", mark);
    return () => {
      document.removeEventListener("visibilitychange", mark);
      window.removeEventListener("focus", mark);
    };
  }, [id, upTo, lastReadMessageId, atBottom, mutate, scroller]);
}

export function useCatchUp(id: number) {
  const queryClient = useQueryClient();
  const live = useUserSocketLive((state) => state.live);

  useEffect(() => {
    const catchUp = () => {
      if (document.hidden) return;
      void fetchNewer(queryClient, id).catch(() => undefined);
    };
    catchUpIfBehind(queryClient, id);
    document.addEventListener("visibilitychange", catchUp);
    const timer = live ? undefined : setInterval(catchUp, CATCH_UP_MS);
    return () => {
      document.removeEventListener("visibilitychange", catchUp);
      clearInterval(timer);
    };
  }, [queryClient, id, live]);
}

const JUMP_PAGES = 10;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export type JumpTarget = {
  has: (message: ChatMessage) => boolean;
  selector: string;
};

export type JumpOptions = {
  focus?: boolean;
  block?: ScrollLogicalPosition;
  instant?: boolean;
  quiet?: boolean;
  highlight?: boolean;
};

const HIGHLIGHT_MS = 1500;
const highlightTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

function flash(el: HTMLElement) {
  clearTimeout(highlightTimers.get(el));
  el.dataset.highlight = "";
  highlightTimers.set(
    el,
    setTimeout(() => delete el.dataset.highlight, HIGHLIGHT_MS),
  );
}

/**
 * Resolves once a smooth scroll of `el` ends, at once when nothing scrolls, and after a cap
 * where `scrollend` is missing.
 */
function scrollSettled(el: HTMLElement) {
  return new Promise<void>((resolve) => {
    let moved = false;
    const onScroll = () => {
      moved = true;
    };
    const done = () => {
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", done);
      clearTimeout(idle);
      clearTimeout(cap);
      resolve();
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", done);
    const idle = setTimeout(() => {
      if (!moved) done();
    }, 100);
    const cap = setTimeout(done, 2000);
  });
}

export function useJumpToMessage({
  id,
  scroller,
  markOlder,
  leaveEnd,
  olderPage,
}: {
  id: number;
  scroller: RefObject<HTMLElement | null>;
  markOlder: () => void;
  leaveEnd: () => void;
  olderPage: { fetch: () => Promise<{ failed: boolean }>; resync: () => Promise<unknown> };
}) {
  const queryClient = useQueryClient();
  const mounted = useMountedRef();

  return async (
    target: JumpTarget,
    {
      focus = true,
      block = "center",
      instant = false,
      quiet = false,
      highlight = false,
    }: JumpOptions = {},
  ) => {
    const data = () => queryClient.getQueryData<ThreadData>(threadOptions(id).queryKey);
    const held = () => {
      const cached = data();
      return cached ? threadMessages(cached).some(target.has) : false;
    };
    let loaded = 0;
    let failed = false;
    while (!held() && loaded < JUMP_PAGES && data()?.pages.at(-1)?.hasMore) {
      markOlder();
      failed = (await olderPage.fetch()).failed;
      if (failed || !mounted.current) break;
      loaded += 1;
      await nextFrame();
    }
    if (!mounted.current) return false;
    if (loaded > 0) void olderPage.resync();
    const found = held();
    let el: HTMLElement | null = null;
    for (let tries = 0; found && !el && tries < 10; tries++) {
      el = scroller.current?.querySelector<HTMLElement>(target.selector) ?? null;
      if (!el) await nextFrame();
    }
    if (!el) {
      if (!quiet) {
        toastManager.add({
          title: failed ? m.common_error_loading_data() : m.chat_jump_too_far(),
        });
      }
      return false;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const smooth = !instant && !reduced;
    const landed = highlight && smooth && scroller.current ? scrollSettled(scroller.current) : null;
    // the pages just loaded grow the thread, which would pull it back to its end
    if (loaded > 0) leaveEnd();
    el.scrollIntoView({ block, behavior: smooth ? "smooth" : "instant" });
    if (focus) el.focus({ preventScroll: true });
    if (highlight) {
      const target = el;
      if (landed) void landed.then(() => flash(target));
      else flash(target);
    }
    return true;
  };
}

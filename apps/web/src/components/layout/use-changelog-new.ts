import { useHydrated } from "@tanstack/react-router";

import { m } from "@/paraglide/messages";
import { useChangelogStore } from "@/stores/changelog";

import { CHANGELOG } from "./changelog-entries";

const NEW_FOR_DAYS = 5;

const LATEST = CHANGELOG[0];
const LATEST_KEY = `${LATEST.date}:${LATEST.items.length}`;

function expiresAt(date: string): number {
  const [year = 0, month = 1, day = 1] = (date.split(" - ").at(-1) ?? date).split("-").map(Number);
  return new Date(year, month - 1, day + 1 + NEW_FOR_DAYS).getTime();
}

const LATEST_IS_RECENT = Date.now() < expiresAt(LATEST.date);

export function useChangelogNew() {
  const hydrated = useHydrated();
  const seen = useChangelogStore((s) => s.seen);
  const markSeen = useChangelogStore((s) => s.markSeen);
  const isNew = hydrated && LATEST_IS_RECENT && seen !== LATEST_KEY;

  return {
    isNew,
    label: isNew ? m.common_changelog_new() : m.common_changelog(),
    markSeen: () => markSeen(LATEST_KEY),
  };
}

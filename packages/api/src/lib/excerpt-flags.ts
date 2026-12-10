import { FLAG_CATEGORIES, type FlagCategory } from "../schemas/chat";
import type { ExcerptEntry } from "../schemas/moderation";
import { scanMessage } from "./scam-patterns";

export function flagExcerpt(
  entries: ExcerptEntry[],
): (ExcerptEntry & { flagged: FlagCategory[] })[] {
  return entries.map((entry) => {
    if (!entry.fromTarget) return { ...entry, flagged: [] };
    const found = new Set([
      ...scanMessage(entry.body ?? ""),
      ...scanMessage(entry.offer?.note ?? ""),
    ]);
    return { ...entry, flagged: FLAG_CATEGORIES.filter((category) => found.has(category)) };
  });
}

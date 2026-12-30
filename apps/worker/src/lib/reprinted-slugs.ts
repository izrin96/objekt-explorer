import { REPRINTED_SLUGS_TTL_SECONDS } from "@repo/api/lib/reprinted-slugs";

const DIALOG_MAX_AGE_SECONDS = 60 * 60;

/**
 * Whether a run without an RS rule should read the set all the same, so that the rule dialog finds
 * one before the first RS rule exists. `ttl` is what Redis answers, -2 for no key.
 */
export const dialogNeedsRead = (ttl: number) =>
  ttl < REPRINTED_SLUGS_TTL_SECONDS - DIALOG_MAX_AGE_SECONDS;

type Steps = {
  read: () => Promise<string[]>;
  keep: (slugs: string[]) => Promise<unknown>;
  warn: (message: string, error?: unknown) => void;
};

/**
 * One run's set: read and kept at the first call, however many follow. Null when the read failed or
 * found nothing, which means the marks are being rebuilt: the run then leaves its RS rules alone.
 */
export function reprintedForRun({ read, keep, warn }: Steps) {
  let answer: Promise<ReadonlySet<string> | null> | undefined;
  const load = async () => {
    let slugs: string[];
    try {
      slugs = await read();
    } catch (error) {
      warn("Reprinted slugs not read; RS rules left as they are:", error);
      return null;
    }
    if (slugs.length === 0) {
      warn("No collection has a marked reprint; RS rules left as they are");
      return null;
    }
    try {
      await keep(slugs);
    } catch (error) {
      warn("Reprinted slugs not kept for the rule dialog:", error);
    }
    return new Set(slugs);
  };
  return () => (answer ??= load());
}

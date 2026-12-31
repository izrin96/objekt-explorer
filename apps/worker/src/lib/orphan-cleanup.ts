import { HOUR_MS } from "@repo/api/lib/time";
import { THUMBNAIL_WIDTHS, thumbnailFile } from "@repo/lib/thumbnail-sizes";

import { MEDIA_PREFIX } from "./media-copy";

const MIN_AGE_MS = 2 * HOUR_MS;

type Listed = { key: string; lastModified: number };

/** Every file of the thumbnail stored at `key`. */
export function thumbnailKeys(key: string) {
  return [key, ...THUMBNAIL_WIDTHS.map((width) => thumbnailFile(key, width))];
}

export function planOrphans(p: {
  objects: readonly Listed[];
  activeKeys: ReadonlySet<string>;
  rowCopyKeys: ReadonlySet<string>;
  now: number;
}) {
  const hasMedia = p.objects.some((o) => o.key.startsWith(MEDIA_PREFIX));
  if (hasMedia && p.rowCopyKeys.size === 0) return { ok: false as const };

  let tooNew = 0;
  const orphans: string[] = [];
  for (const o of p.objects) {
    if (p.activeKeys.has(o.key)) continue;
    if (!(p.now - o.lastModified >= MIN_AGE_MS)) {
      tooNew += 1;
      continue;
    }
    orphans.push(o.key);
  }
  return { ok: true as const, orphans, tooNew };
}

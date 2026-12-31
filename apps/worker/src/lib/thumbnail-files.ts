import { THUMBNAIL_WIDTHS, thumbnailFile, thumbnailSrcSet } from "@repo/lib/thumbnail-sizes";

export async function resizeToWebp(source: ArrayBuffer, width: number) {
  return await new Bun.Image(source).resize(width).webp({ quality: 80 }).toBuffer();
}

export function planThumbnailFiles(p: {
  urls: readonly (string | null)[];
  stored: ReadonlySet<string>;
  keyFromUrl: (url: string) => string | null;
}) {
  const missing: { url: string; key: string; widths: (typeof THUMBNAIL_WIDTHS)[number][] }[] = [];
  const outsideStorage: string[] = [];
  let thumbnails = 0;
  for (const url of p.urls) {
    if (!url || !thumbnailSrcSet(url)) continue;
    const key = p.keyFromUrl(url);
    if (!key) {
      outsideStorage.push(url);
      continue;
    }
    thumbnails += 1;
    const widths = THUMBNAIL_WIDTHS.filter((width) => !p.stored.has(thumbnailFile(key, width)));
    if (widths.length > 0) missing.push({ url, key, widths });
  }
  return { thumbnails, missing, outsideStorage };
}

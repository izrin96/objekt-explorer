export const THUMBNAIL_WIDTHS = [160, 320, 420] as const;

const STORED_WIDTH = 583;
const STORED_THUMBNAIL = /^[^?#]*\/collection-images\/thumbnail\/[^/?#]+\.webp$/;

export function thumbnailFile(urlOrKey: string, width: (typeof THUMBNAIL_WIDTHS)[number]) {
  return urlOrKey.replace(/\.webp$/, `-${width}w.webp`);
}

export function thumbnailSrcSet(url: string | undefined) {
  if (!url || !STORED_THUMBNAIL.test(url)) return undefined;
  return [
    ...THUMBNAIL_WIDTHS.map((width) => `${thumbnailFile(url, width)} ${width}w`),
    `${url} ${STORED_WIDTH}w`,
  ].join(", ");
}

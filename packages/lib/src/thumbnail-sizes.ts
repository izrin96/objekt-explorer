export const THUMBNAIL_WIDTHS = [160, 320, 420] as const;

const STORED_WIDTH = 583;
const STORED_THUMBNAIL = /^[^?#]*\/collection-images\/thumbnail\/[^/?#]+\.webp$/;

/** `name` is a stored thumbnail's URL or its storage key. */
export function thumbnailFile(name: string, width: (typeof THUMBNAIL_WIDTHS)[number]) {
  return name.replace(/\.webp$/, `-${width}w.webp`);
}

/** Undefined for a picture with no smaller files, such as Cosmo's own. */
export function thumbnailSrcSet(url: string | undefined) {
  if (!url || !STORED_THUMBNAIL.test(url)) return undefined;
  return [
    ...THUMBNAIL_WIDTHS.map((width) => `${thumbnailFile(url, width)} ${width}w`),
    `${url} ${STORED_WIDTH}w`,
  ].join(", ");
}

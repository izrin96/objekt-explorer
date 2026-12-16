/** Hover title of a strip thumbnail: the objekt's name, then the ratio's wording when it has one. */
export function stripTileTitle(name: string | undefined, ratio: string | undefined) {
  if (name && ratio) return `${name} · ${ratio}`;
  return name ?? ratio;
}

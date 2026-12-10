export function fitCount(
  width: number,
  total: number,
  {
    thumb,
    gap,
    fallback,
    reserve = 0,
    lines = 1,
  }: { thumb: number; gap: number; fallback: number; reserve?: number; lines?: number },
) {
  if (width <= 0) return Math.min(fallback, total);
  const perLine = (room: number) => Math.max(Math.floor((room + gap) / (thumb + gap)), 0);
  const lastRoom = reserve > 0 ? width - reserve - gap : width;
  const slots = perLine(width) * (lines - 1) + perLine(lastRoom);
  if (slots >= total) return total;
  return Math.max(slots - 1, 0);
}

export function hiddenCopies(copies: number, shown: readonly { qty?: number }[]) {
  return Math.max(copies - shown.reduce((sum, item) => sum + (item.qty ?? 1), 0), 0);
}

/** The unread count as the tab shows it: plain digits in every locale, capped at 99+. */
export function tabCount(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** The tab title for an unread count over the page's own title: no prefix at 0. */
export function tabTitle(count: number, base: string): string {
  return count > 0 ? `(${tabCount(count)}) ${base}` : base;
}

/** A title someone else wrote over ours (an extension adding its own marker), without our prefix. */
export function tabBase(count: number, title: string): string {
  const prefix = tabTitle(count, "");
  return prefix ? title.replace(prefix, "") : title;
}

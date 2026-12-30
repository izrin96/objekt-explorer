export function wantRows<T extends { slug: string }>(rows: T[], held: ReadonlySet<string>) {
  const left = rows.filter((row) => !held.has(row.slug));
  return { rows: left, allHeld: rows.length > 0 && left.length === 0 };
}

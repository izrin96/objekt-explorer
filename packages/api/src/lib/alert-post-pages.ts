export type AlertType = "want_match" | "have_wanted";

export type AlertPostRow = {
  post_id: number;
  type: string;
  partner_id: number | null;
  user_id: string;
  slug: string;
};

const isSource: Record<AlertType, (row: AlertPostRow) => boolean> = {
  want_match: (row) => row.type === "have" || row.type === "sale",
  have_wanted: (row) => row.type === "want" || row.partner_id !== null,
};

export const alertPostKey = (type: AlertType, postId: number) => `${type}:${postId}`;

// Keyed by type too: one trade_post row can be two Browse posts, or have one side off Trade,
// so the two alert types of one post id may open different pages, or only one of them a page.
export function alertPostSources(
  wanted: readonly { type: AlertType; postId: number }[],
  rows: readonly AlertPostRow[],
) {
  const sources = new Map<string, AlertPostRow>();
  for (const { type, postId } of wanted) {
    const row = rows.find((r) => r.post_id === postId && isSource[type](r));
    if (row) sources.set(alertPostKey(type, postId), row);
  }
  return sources;
}

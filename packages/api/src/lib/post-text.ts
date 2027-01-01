import { normalizeUserText } from "../schemas/common/user-text";

const sameText = (text: string) => text.replace(/\s+/g, " ").trim();

/** Drops repeats by the same rule as Trade's `notedSides`. */
export function postText(texts: readonly (string | null)[]): string | null {
  const shown: string[] = [];
  for (const text of texts) {
    const clean = text && normalizeUserText(text);
    if (clean && !shown.some((other) => sameText(other) === sameText(clean))) shown.push(clean);
  }
  return shown.length > 0 ? shown.join("\n\n") : null;
}

import { normalizeUserText } from "../schemas/common/user-text";

const sameText = (text: string) => text.replace(/\s+/g, " ").trim();

/** The texts of a post's lists as one, the leading list's first, each once however it is spaced. */
export function postText(texts: readonly (string | null)[]): string | null {
  const shown: string[] = [];
  for (const text of texts) {
    const clean = text && normalizeUserText(text);
    if (clean && !shown.some((other) => sameText(other) === sameText(clean))) shown.push(clean);
  }
  return shown.length > 0 ? shown.join("\n\n") : null;
}

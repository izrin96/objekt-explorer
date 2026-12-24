import { getLocale } from "@/paraglide/runtime";

/** Japanese runs sentences together; en and ko put a space between. */
export const sentenceGap = (locale: string = getLocale()) => (locale === "ja" ? "" : " ");

export const joinSentences = (
  parts: readonly (string | null | undefined)[],
  locale: string = getLocale(),
) => parts.filter(Boolean).join(sentenceGap(locale));

const listFormats = new Map<string, Intl.ListFormat>();

const LIST_FORMAT = {
  prose: { type: "conjunction", style: "long" },
  compact: { type: "conjunction", style: "narrow" },
  either: { type: "disjunction", style: "long" },
} as const;

/** `prose` for a sentence ("A, B, and C"), `compact` for a dense line ("A, B, C"), `either` for a choice ("A, B, or C"). */
export function joinList(
  items: readonly string[],
  kind: keyof typeof LIST_FORMAT = "prose",
  locale: string = getLocale(),
) {
  const key = `${locale}:${kind}`;
  let format = listFormats.get(key);
  if (!format) {
    format = new Intl.ListFormat(locale, LIST_FORMAT[kind]);
    listFormats.set(key, format);
  }
  return format.format(items);
}

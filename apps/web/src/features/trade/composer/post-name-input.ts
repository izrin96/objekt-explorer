import { POST_NAME_MAX } from "@repo/api/schemas/trade";

const LINE_BREAKS = /[\r\n\u2028\u2029]+/g;

export function clipPostName(text: string): string {
  const chars = Array.from(text);
  return chars.length > POST_NAME_MAX ? chars.slice(0, POST_NAME_MAX).join("") : text;
}

export function pastePostName(
  value: string,
  start: number,
  end: number,
  pasted: string,
): { value: string; caret: number } {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const room = Math.max(0, POST_NAME_MAX - Array.from(before + after).length);
  const added = Array.from(pasted.replace(LINE_BREAKS, " ")).slice(0, room).join("");
  return { value: before + added + after, caret: before.length + added.length };
}

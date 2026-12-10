export const PARTNER_TOKEN = "⁣partner⁣";

export function splitAround(text: string, token: string) {
  const at = text.indexOf(token);
  if (at === -1) return null;
  return { before: text.slice(0, at), after: text.slice(at + token.length) };
}

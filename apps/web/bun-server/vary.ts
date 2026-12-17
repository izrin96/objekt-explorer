/** Whether a `Vary` value lists `Accept-Encoding` or `*` as a field of its own (not as part of another name). */
export function varyNamesAcceptEncoding(vary: string | null): boolean {
  return (vary ?? "")
    .split(",")
    .map((field) => field.trim().toLowerCase())
    .some((field) => field === "accept-encoding" || field === "*");
}

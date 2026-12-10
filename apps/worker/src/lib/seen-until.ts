export function seenUntilOf(headIso: string, heldFromMs: number | null) {
  return heldFromMs != null && heldFromMs - 1000 < Date.parse(headIso)
    ? new Date(heldFromMs - 1000).toISOString()
    : headIso;
}

export function blockTimeOf(hexTimestamp: string) {
  return new Date(Number.parseInt(hexTimestamp, 16) * 1000).toISOString();
}

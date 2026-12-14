export function keepTransferable<T extends { transferable: boolean }>(
  copies: readonly T[],
): { kept: T[]; untransferable: number } {
  const kept = copies.filter((copy) => copy.transferable);
  return { kept, untransferable: copies.length - kept.length };
}

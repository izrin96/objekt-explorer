const AGGREGATE3 = "0x82ad56cb";
const OWNER_OF = "6352211e";
const ADDRESS_WORD = /^0{24}[0-9a-f]{40}$/;

const word = (value: bigint | number) => value.toString(16).padStart(64, "0");

/** Calldata for Multicall3 `aggregate3`, one `ownerOf(tokenId)` per token, each allowed to fail. */
export function encodeOwnerOf(target: string, tokenIds: readonly string[]) {
  const address = word(BigInt(target));
  // each Call3 is 6 words: target, allowFailure, bytes offset, length, then 36 bytes padded to 2 words
  const callWords = 6;
  const offsets = tokenIds.map((_, i) => word((tokenIds.length + i * callWords) * 32));
  const calls = tokenIds.map((tokenId) => {
    const callData = `${OWNER_OF}${word(BigInt(tokenId))}`.padEnd(2 * 64, "0");
    return `${address}${word(1)}${word(0x60)}${word(36)}${callData}`;
  });
  return `${AGGREGATE3}${word(32)}${word(tokenIds.length)}${offsets.join("")}${calls.join("")}`;
}

/**
 * Each entry of an `aggregate3` return as the token's lowercased owner, or `null` when the call
 * failed (a token that does not exist reverts) or returned anything but one address word.
 */
export function decodeOwnerOf(result: string, count: number): (string | null)[] {
  const hex = (result.startsWith("0x") ? result.slice(2) : result).toLowerCase();
  const readWord = (byte: number) => {
    const slice = hex.slice(byte * 2, byte * 2 + 64);
    if (slice.length !== 64) throw new Error(`aggregate3 result ends at byte ${byte}`);
    return slice;
  };
  const readNumber = (byte: number) => Number.parseInt(readWord(byte), 16);

  const array = readNumber(0);
  const length = readNumber(array);
  if (length !== count) {
    throw new Error(`aggregate3 returned ${length} entries for ${count} calls`);
  }
  const owners: (string | null)[] = [];
  for (let i = 0; i < length; i++) {
    const entry = array + 32 + readNumber(array + 32 + i * 32);
    const success = readNumber(entry) === 1;
    const data = entry + readNumber(entry + 32);
    const dataLength = readNumber(data);
    if (!success || dataLength !== 32) {
      owners.push(null);
      continue;
    }
    const value = readWord(data + 32);
    owners.push(ADDRESS_WORD.test(value) ? `0x${value.slice(24)}` : null);
  }
  return owners;
}

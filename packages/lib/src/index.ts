// some was taken from https://github.com/teamreflex/cosmo-web/blob/main/packages/util/src/index.ts

/**
 * lowercases the incoming address
 * necessary due to archives returning addresses in lowercase
 */
export const addr = (address: string) => address.toLowerCase();

/**
 * Check if an address is valid.
 */
export function isAddress(address: string) {
  return /^0x[a-fA-F0-9]{40}$/g.test(address);
}

/**
 * Addresses that may need special handling, on Base (Cosmo's chain since 2026-12-07).
 */
export const Addresses = {
  NULL: addr("0x0000000000000000000000000000000000000000"),
  SPIN: addr("0xD3D5f29881ad87Bb10C1100e2c709c9596dE345F"),
  OBJEKT: addr("0xfff1b07ea8439d571c35dd36e942c66e3f63f56c"),
  COMO: addr("0x15dce03f0e2e8bdb6f3b0e737cf7c38f7fea7f5b"),
  GRAVITY: addr("0x06e4f92d6284d12848ff4fa2e9394236bdf2ec12"),
  // receives a copy of every COMO mint, so it is never a holder
  COMO_LEDGER: addr("0xb85d3e4315ee17cb4862b8b406617d3f4ceae0de"),
};

/**
 * Chunk an array into chunks of a given size.
 */
export async function chunk<T>(
  arr: T[],
  chunkSize: number,
  callback: (chunk: T[]) => Promise<void>,
) {
  for (let i = 0; i < arr.length; i += chunkSize) {
    const chunk = arr.slice(i, i + chunkSize);
    await callback(chunk);
  }
}

/**
 * Chunk an array, collecting the rows each chunk returns.
 */
export async function chunkMap<T, R>(
  arr: T[],
  chunkSize: number,
  callback: (chunk: T[]) => Promise<R[]>,
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < arr.length; i += chunkSize) {
    results.push(...(await callback(arr.slice(i, i + chunkSize))));
  }
  return results;
}

/**
 * Slugify a string for objekt collection IDs.
 */
export function slugifyObjekt(collectionId: string): string {
  return (
    collectionId
      .toLowerCase()
      // replace diacritics
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      // remove non-alphanumeric characters
      .replace(/[^\w\s-]/g, "")
      // replace spaces with hyphens
      .replace(/\s+/g, "-")
  );
}

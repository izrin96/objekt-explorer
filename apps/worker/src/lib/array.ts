export const unique = <T>(values: T[]) => [...new Set(values)];

export function chunks<T>(values: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < values.length; i += size) out.push(values.slice(i, i + size));
  return out;
}

/** Unlike `Promise.all`, nothing is still running when it throws, so the caller can clean up. */
export async function settleAll(promises: Promise<unknown>[]) {
  const results = await Promise.allSettled(promises);
  const failed = results.find((result) => result.status === "rejected");
  if (failed) throw failed.reason;
}

export type KnownRow = { address: string; nickname: string | null; cosmoId: number | null };
export type FoundUser = { nickname: string; address: string; cosmoId: number };
export type Verdict = "write" | "moved" | "name-held";

/**
 * Caching a profile takes its nickname off every other row. That is right for a rename and wrong
 * for an account Cosmo moved to a new wallet: the old row keeps the site link, pins and lists, so
 * the profile splits. Such an account waits for its `address_map` entry instead.
 */
export function createKnownUsers(rows: KnownRow[]) {
  const addressOfId = new Map<number, string>();
  const idOfAddress = new Map<string, number>();
  const addressOfNickname = new Map<string, string>();
  const nicknameOfAddress = new Map<string, string>();
  let maxId = 0;

  for (const row of rows) {
    const address = row.address.toLowerCase();
    if (row.cosmoId !== null) {
      addressOfId.set(row.cosmoId, address);
      idOfAddress.set(address, row.cosmoId);
      if (row.cosmoId > maxId) maxId = row.cosmoId;
    }
    if (row.nickname !== null) {
      const nickname = row.nickname.toLowerCase();
      addressOfNickname.set(nickname, address);
      nicknameOfAddress.set(address, nickname);
    }
  }

  function judge(user: FoundUser): Verdict {
    const address = user.address.toLowerCase();
    const cached = addressOfId.get(user.cosmoId);
    if (cached !== undefined) return cached === address ? "write" : "moved";

    const holder = addressOfNickname.get(user.nickname.toLowerCase());
    if (holder === undefined || holder === address) return "write";
    // a holder with an id of its own is another account that gave the name up; one without may be
    // this account at its old wallet
    return idOfAddress.has(holder) ? "write" : "name-held";
  }

  /** Mirrors what caching `user` does to the rows, so later verdicts in the same run see it. */
  function accept(user: FoundUser) {
    const address = user.address.toLowerCase();
    const nickname = user.nickname.toLowerCase();

    const holder = addressOfNickname.get(nickname);
    if (holder !== undefined && holder !== address) {
      nicknameOfAddress.delete(holder);
      const holderId = idOfAddress.get(holder);
      if (holderId !== undefined) {
        idOfAddress.delete(holder);
        addressOfId.delete(holderId);
      }
    }

    const previous = nicknameOfAddress.get(address);
    if (previous !== undefined && previous !== nickname) addressOfNickname.delete(previous);

    addressOfNickname.set(nickname, address);
    nicknameOfAddress.set(address, nickname);
    addressOfId.set(user.cosmoId, address);
    idOfAddress.set(address, user.cosmoId);
  }

  return {
    judge,
    accept,
    hasId: (id: number) => addressOfId.has(id),
    maxId,
    size: addressOfId.size,
  };
}

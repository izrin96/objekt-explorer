import { Addresses } from "@repo/lib";

export type RemintDecision =
  /** the owner already holds it on the new chain: nothing changes */
  | { kind: "skip" }
  /** a real change of hands: record a transfer from `from` and move the objekt */
  | { kind: "transfer"; from: string }
  /** the owner's new wallet, new to the map: add owner → receiver, move the objekt only */
  | { kind: "map" }
  /** the owner's new wallet as the map already names it: move the objekt only */
  | { kind: "move" };

export type RemintInput = {
  /** the objekt's recorded owner */
  owner: string;
  /** the re-mint's receiver */
  to: string;
  spin: string;
  /** the owner's `base_address` when the owner is an `address_map` key */
  baseOf: string | undefined;
  /** whether at least one `address_map` entry has the owner as its `base_address` */
  isBase: boolean;
};

/**
 * What a chain-move re-mint of an objekt the database already records does (design Decision 2).
 * It is never a mint: the objekt keeps its mint, serial, collection and transferability.
 */
export function decideRemint({ owner, to, spin, baseOf, isBase }: RemintInput): RemintDecision {
  if (owner === to) return { kind: "skip" };
  // neither is a person, so never a map entry; a burned token minted again is a mint
  if (owner === spin || owner === Addresses.NULL) return { kind: "transfer", from: owner };
  if (baseOf !== undefined) {
    return baseOf === to ? { kind: "move" } : { kind: "transfer", from: baseOf };
  }
  if (isBase) return { kind: "transfer", from: owner };
  // an entry owner → spin would rewrite the owner's whole history to the spin address
  if (to === spin) return { kind: "transfer", from: owner };
  return { kind: "map" };
}

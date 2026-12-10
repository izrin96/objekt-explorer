import { Addresses } from "@repo/lib";

export type RemintDecision =
  | { kind: "skip" }
  | { kind: "transfer"; from: string }
  | { kind: "map" }
  | { kind: "move" };

export type RemintInput = {
  owner: string;
  to: string;
  spin: string;
  baseOf: string | undefined;
  isBase: boolean;
};

export function decideRemint({ owner, to, spin, baseOf, isBase }: RemintInput): RemintDecision {
  if (owner === to) return { kind: "skip" };
  if (owner === spin || owner === Addresses.NULL) return { kind: "transfer", from: owner };
  if (baseOf !== undefined) {
    return baseOf === to ? { kind: "move" } : { kind: "transfer", from: baseOf };
  }
  if (isBase) return { kind: "transfer", from: owner };
  if (to === spin) return { kind: "transfer", from: owner };
  return { kind: "map" };
}

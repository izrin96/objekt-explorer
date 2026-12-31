import { expect, test } from "bun:test";

import { marketListingsInputSchema } from "./market";

const parse = (version?: string) =>
  marketListingsInputSchema.safeParse({ collectionSlug: "atom01-jiwoo-107z", version });

test("listings take either version, or none, and refuse another", () => {
  expect(parse("original").data?.version).toBe("original");
  expect(parse("reprint").data?.version).toBe("reprint");
  expect(parse().success).toBe(true);
  expect(parse().data?.version).toBeUndefined();
  expect(parse("first").success).toBe(false);
});

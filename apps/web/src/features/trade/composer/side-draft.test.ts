import { describe, expect, test } from "bun:test";

import {
  EMPTY_SIDE,
  sideProfile,
  startBlock,
  startSideInput,
  withCurrency,
  withSlugOf,
} from "./side-draft";

const PROFILES = [{ address: "0xaaa" }, { address: "0xbbb" }];

describe("sideProfile", () => {
  test("follows the first linked profile until one is picked", () => {
    expect(sideProfile(EMPTY_SIDE, PROFILES)).toBe("0xaaa");
    expect(sideProfile({ ...EMPTY_SIDE, profileAddress: "0xbbb" }, PROFILES)).toBe("0xbbb");
    expect(sideProfile(EMPTY_SIDE, [])).toBeNull();
  });
});

describe("withCurrency", () => {
  const lists = [
    { listType: "have", currency: null },
    { listType: "sale", currency: "MYR" },
    { listType: "sale", currency: "KRW" },
  ];

  test("nothing typed takes the newest sale list's", () => {
    expect(withCurrency(EMPTY_SIDE, lists, "EUR").currency).toBe("MYR");
  });

  test("with no sale list, the one in Settings", () => {
    expect(withCurrency(EMPTY_SIDE, [lists[0]!], "EUR").currency).toBe("EUR");
  });

  test("an emptied field stays empty, and blocks the side", () => {
    const emptied = withCurrency({ ...EMPTY_SIDE, currency: "" }, lists, "EUR");
    expect(emptied.currency).toBe("");
    expect(startBlock("sale", emptied, PROFILES)).toBe("needs_currency");
  });
});

describe("startBlock", () => {
  test("a have or sale side needs a profile, a want side none", () => {
    expect(startBlock("have", EMPTY_SIDE, [])).toBe("needs_profile");
    expect(startBlock("sale", { ...EMPTY_SIDE, currency: "USD" }, [])).toBe("needs_profile");
    expect(startBlock("want", EMPTY_SIDE, [])).toBeNull();
    expect(startBlock("have", EMPTY_SIDE, PROFILES)).toBeNull();
  });

  test("a sale side needs a three-letter currency", () => {
    expect(startBlock("sale", EMPTY_SIDE, PROFILES)).toBe("needs_currency");
    expect(startBlock("sale", { ...EMPTY_SIDE, currency: "US" }, PROFILES)).toBe("needs_currency");
    expect(startBlock("sale", { ...EMPTY_SIDE, currency: "usd" }, PROFILES)).toBeNull();
  });
});

describe("startSideInput", () => {
  const post = { kind: "swap" as const, alsoPay: false, alsoSwap: false };

  test("a have side binds to the default profile and takes Hide serials", () => {
    const input = startSideInput(
      "have",
      { ...EMPTY_SIDE, hideSerial: true },
      PROFILES,
      post,
      "New post",
      "abc",
    );
    expect(input).toMatchObject({
      role: "have",
      profileAddress: "0xaaa",
      currency: null,
      hideSerial: true,
      removeOnReceive: false,
      with: "abc",
    });
  });

  test("a sale side sends its currency in capitals and the post's swaps", () => {
    const input = startSideInput(
      "sale",
      { ...EMPTY_SIDE, currency: "usd" },
      PROFILES,
      { kind: "sell", alsoPay: false, alsoSwap: true },
      "New post",
      undefined,
    );
    expect(input).toMatchObject({ currency: "USD", takesSwaps: true });
  });

  test("a want side has no profile and starts open to what the post does", () => {
    const want = (alsoPay: boolean, kind: "swap" | "buy") =>
      startSideInput(
        "want",
        EMPTY_SIDE,
        PROFILES,
        { kind, alsoPay, alsoSwap: false },
        "New post",
        undefined,
      );
    expect(want(false, "swap")).toMatchObject({
      profileAddress: null,
      removeOnReceive: true,
      openTo: "swaps",
    });
    expect(want(true, "swap").openTo).toBe("both");
    expect(want(false, "buy").openTo).toBe("buying");
  });
});

describe("withSlugOf", () => {
  const lists = [
    { slug: "spares", postOnly: false },
    { slug: "own-want", postOnly: true },
    { slug: "own-sale", postOnly: true },
  ];
  const picks = (over: Partial<Record<"have" | "sale" | "want", string | null>>) => ({
    have: null,
    sale: null,
    want: null,
    ...over,
  });

  test("a followed Has and an own Wants give Wants' slug", () => {
    expect(withSlugOf(picks({ have: "spares", want: "own-want" }), lists, null)).toBe("own-want");
  });

  test("the first own side in the order have, sale, want", () => {
    expect(withSlugOf(picks({ sale: "own-sale", want: "own-want" }), lists, null)).toBe("own-sale");
  });

  test("only followed sides give Edit post's anchor when it is post-only, else none", () => {
    const withAnchor = [...lists, { slug: "anchor", postOnly: true }];
    expect(withSlugOf(picks({ have: "spares" }), withAnchor, "anchor")).toBe("anchor");
    expect(withSlugOf(picks({ have: "spares" }), lists, "spares")).toBeUndefined();
    expect(withSlugOf(picks({ have: "spares" }), lists, "unknown")).toBeUndefined();
    expect(withSlugOf(picks({ have: "spares" }), lists, null)).toBeUndefined();
    expect(withSlugOf(picks({}), lists, null)).toBeUndefined();
  });
});

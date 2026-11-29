import { describe, expect, test } from "bun:test";

import { EMPTY_SIDE, sideProfile, startBlock, startSideInput } from "./side-draft";

const PROFILES = [{ address: "0xaaa" }, { address: "0xbbb" }];

describe("sideProfile", () => {
  test("follows the first linked profile until one is picked", () => {
    expect(sideProfile(EMPTY_SIDE, PROFILES)).toBe("0xaaa");
    expect(sideProfile({ ...EMPTY_SIDE, profileAddress: "0xbbb" }, PROFILES)).toBe("0xbbb");
    expect(sideProfile(EMPTY_SIDE, [])).toBeNull();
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

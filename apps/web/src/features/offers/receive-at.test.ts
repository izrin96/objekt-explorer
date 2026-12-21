import { describe, expect, test } from "bun:test";

import { linkedReceiveOptions, offerReceiveAt, receiveAtValue } from "./receive-at";

const MAIN = "0x00000000000000000000000000000000000000a1";
const ALT = "0x00000000000000000000000000000000000000b2";
const THIRD = "0x00000000000000000000000000000000000000c3";

const main = { address: MAIN, nickname: "rin.main", isDefault: true };
const alt = { address: ALT, nickname: "rin.alt", isDefault: false };

describe("receiveAtValue", () => {
  test("not shown with one profile or none", () => {
    expect(receiveAtValue([main], null)).toBeNull();
    expect(receiveAtValue([], null)).toBeNull();
  });

  test("starts on the default profile when nothing was chosen", () => {
    expect(receiveAtValue([alt, main], null)).toEqual({ value: MAIN, start: MAIN });
  });

  test("shows the chosen profile, keeping the default as the start", () => {
    expect(receiveAtValue([main, alt], ALT)).toEqual({ value: ALT, start: MAIN });
  });

  test("a choice that is not an option shows the default", () => {
    expect(receiveAtValue([main, alt], THIRD)).toEqual({ value: MAIN, start: MAIN });
  });

  test("starts on the first profile when none is the default", () => {
    const options = [alt, { ...main, isDefault: false }];
    expect(receiveAtValue(options, null)).toEqual({ value: ALT, start: ALT });
  });
});

describe("linkedReceiveOptions", () => {
  test("marks the default profile in any letter case and puts it first, the rest in order", () => {
    const profiles = [
      { address: THIRD, nickname: null },
      { address: ALT, nickname: "rin.alt" },
      { address: "0x00000000000000000000000000000000000000A1", nickname: "rin.main" },
    ];
    expect(linkedReceiveOptions(profiles, MAIN)).toEqual([
      {
        address: "0x00000000000000000000000000000000000000A1",
        nickname: "rin.main",
        isDefault: true,
      },
      { address: THIRD, nickname: null, isDefault: false },
      { address: ALT, nickname: "rin.alt", isDefault: false },
    ]);
  });
});

describe("offerReceiveAt", () => {
  test("left out until the sender picks", () => {
    expect(offerReceiveAt([main, alt], null)).toBeUndefined();
  });

  test("left out when the sender picks their default", () => {
    expect(offerReceiveAt([main, alt], MAIN)).toBeUndefined();
  });

  test("sends another profile the sender picked", () => {
    expect(offerReceiveAt([main, alt], ALT)).toBe(ALT);
  });

  test("left out when the pick is no longer linked", () => {
    expect(offerReceiveAt([main, alt], THIRD)).toBeUndefined();
  });
});

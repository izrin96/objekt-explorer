import { afterEach, describe, expect, test } from "bun:test";

import { overwriteGetLocale } from "@/paraglide/runtime";

import { acceptEndsText } from "./accept-ends";

const LOCALES = ["en", "ko", "ja"] as const;
const NAMES = ["jinsoul.blue", "haseul.k", "go.won", "lip.soul", "eun.bi"];
const inEach = (count: number) => {
  const ends = NAMES.slice(0, count).map((partnerName, i) => ({
    conversationId: i + 1,
    partnerName,
  }));
  return LOCALES.map((locale) => {
    overwriteGetLocale(() => locale);
    return acceptEndsText(ends);
  });
};

afterEach(() => overwriteGetLocale(() => "en"));

describe("acceptEndsText", () => {
  test("no offer", () => {
    expect(inEach(0)).toEqual([null, null, null]);
  });

  test("one offer", () => {
    expect(inEach(1)).toEqual([
      "Accepting also cancels your offer with jinsoul.blue.",
      "수락하면 jinsoul.blue님과의 제안도 취소됩니다.",
      "承諾すると、jinsoul.blueさんとのオファーもキャンセルされます。",
    ]);
  });

  test("two offers", () => {
    expect(inEach(2)).toEqual([
      "Accepting also cancels your offers with jinsoul.blue and haseul.k.",
      "수락하면 jinsoul.blue님, haseul.k님과의 제안도 취소됩니다.",
      "承諾すると、jinsoul.blueさん、haseul.kさんとのオファーもキャンセルされます。",
    ]);
  });

  test("three offers", () => {
    expect(inEach(3)).toEqual([
      "Accepting also cancels your offers with jinsoul.blue, haseul.k and 1 more.",
      "수락하면 jinsoul.blue님, haseul.k님 외 1명과의 제안도 취소됩니다.",
      "承諾すると、jinsoul.blueさん、haseul.kさんほか1人とのオファーもキャンセルされます。",
    ]);
  });

  test("five offers", () => {
    expect(inEach(5)).toEqual([
      "Accepting also cancels your offers with jinsoul.blue, haseul.k and 3 more.",
      "수락하면 jinsoul.blue님, haseul.k님 외 3명과의 제안도 취소됩니다.",
      "承諾すると、jinsoul.blueさん、haseul.kさんほか3人とのオファーもキャンセルされます。",
    ]);
  });
});

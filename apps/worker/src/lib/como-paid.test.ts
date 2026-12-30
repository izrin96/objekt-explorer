import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import { type ReceiptLog, ownerGotComo } from "./como-paid";

const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const TRANSFER_SINGLE = "0xc3d58168c5ae7397731d063d5bbf3d657854427343f4c083240f7aacaa2d0f62";
const RIN = "0x1111111111111111111111111111111111111111";
const MIA = "0x2222222222222222222222222222222222222222";

const word = (value: string | number) => BigInt(value).toString(16).padStart(64, "0");
const topic = (value: string | number) => `0x${word(value)}`;

const objekt = (tokenId: number, to: string, from = Addresses.NULL): ReceiptLog => ({
  address: Addresses.OBJEKT,
  topics: [TRANSFER, topic(from), topic(to), topic(tokenId)],
  data: "0x",
});
const como = (to: string, amount: number, from = Addresses.NULL): ReceiptLog => ({
  address: Addresses.COMO,
  topics: [TRANSFER_SINGLE, topic(MIA), topic(from), topic(to)],
  data: `0x${word(1)}${word(amount)}`,
});
const operationEnd: ReceiptLog = {
  address: "0x3333333333333333333333333333333333333333",
  topics: ["0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f"],
  data: "0x",
};

describe("ownerGotComo", () => {
  test("COMO minted to the owner with the objekt, before or after it", () => {
    expect(ownerGotComo([objekt(7, RIN), como(RIN, 2), operationEnd], "7")).toBe(true);
    expect(ownerGotComo([como(RIN, 2), objekt(7, RIN), operationEnd], "7")).toBe(true);
  });

  test("none, or an amount of 0", () => {
    expect(ownerGotComo([objekt(7, RIN), operationEnd], "7")).toBe(false);
    expect(ownerGotComo([objekt(7, RIN), como(RIN, 0), operationEnd], "7")).toBe(false);
  });

  test("COMO to somebody else, or sent by a person, does not count", () => {
    expect(ownerGotComo([objekt(7, RIN), como(MIA, 2), operationEnd], "7")).toBe(false);
    expect(ownerGotComo([objekt(7, RIN), como(RIN, 2, MIA), operationEnd], "7")).toBe(false);
  });

  test("COMO of the operations before and after does not count, even for the same owner", () => {
    const operations = [
      [objekt(6, RIN), como(RIN, 1), operationEnd],
      [objekt(7, RIN), operationEnd],
      [objekt(8, RIN), como(RIN, 1), operationEnd],
    ];
    expect(["6", "7", "8"].map((tokenId) => ownerGotComo(operations.flat(), tokenId))).toEqual([
      true,
      false,
      true,
    ]);
  });

  test("a receipt without the mint is refused", () => {
    expect(() => ownerGotComo([objekt(7, MIA, RIN), operationEnd], "7")).toThrow();
  });
});

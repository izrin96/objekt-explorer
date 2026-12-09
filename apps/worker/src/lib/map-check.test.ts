import { describe, expect, test } from "bun:test";

import { judgeEntry, judgeRemint, judgeToken, mintedTo } from "./map-check";

const A = "0x00000000000000000000000000000000000000a1";
const A2 = "0x00000000000000000000000000000000000000a2";
const B = "0x00000000000000000000000000000000000000b1";
const B2 = "0x00000000000000000000000000000000000000b2";
const SPIN = "0x00000000000000000000000000000000000000ff";
const reserved = new Set([SPIN]);

describe("judgeToken", () => {
  const baseOf = new Map([
    [A, B],
    [A2, B2],
  ]);

  test("the entry's own Abstract address matches, whatever its case", () => {
    expect(
      judgeToken({ abstract: A, base: B, chainOwner: A.toUpperCase() }, baseOf, reserved),
    ).toBe("match");
  });

  test("no owner from the chain is unread, never wrong", () => {
    expect(judgeToken({ abstract: A, base: B, chainOwner: null }, baseOf, reserved)).toBe("unread");
  });

  test("the spin address is set apart", () => {
    expect(judgeToken({ abstract: A, base: B, chainOwner: SPIN }, baseOf, reserved)).toBe(
      "reserved",
    );
  });

  test("an owner mapped to another Base address is a mismatch", () => {
    expect(judgeToken({ abstract: A, base: B, chainOwner: A2 }, baseOf, reserved)).toBe("mismatch");
  });

  test("an owner with its own entry onto the same Base address is shared", () => {
    const both = new Map([
      [A, B],
      [A2, B],
    ]);
    expect(judgeToken({ abstract: A, base: B, chainOwner: A2 }, both, reserved)).toBe("shared");
  });

  test("an owner with no entry is unmapped", () => {
    expect(judgeToken({ abstract: A, base: B, chainOwner: B2 }, baseOf, reserved)).toBe("unmapped");
  });
});

describe("judgeEntry", () => {
  test("one wrong token makes the entry wrong, beside any match", () => {
    expect(judgeEntry(["match", "mismatch"])).toBe("wrong");
    expect(judgeEntry(["unmapped"])).toBe("wrong");
  });

  test("a match with nothing wrong confirms it", () => {
    expect(judgeEntry(["match", "unread", "reserved"])).toBe("confirmed");
  });

  test("nothing read leaves it unchecked", () => {
    expect(judgeEntry([])).toBe("unchecked");
    expect(judgeEntry(["unread", "reserved"])).toBe("unchecked");
  });
});

describe("mintedTo", () => {
  const CONTRACT = "0xfff1b07ea8439d571c35dd36e942c66e3f63f56c";
  const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const topic = (address: string) => `0x${address.slice(2).padStart(64, "0")}`;
  const token = (id: number) => `0x${id.toString(16).padStart(64, "0")}`;
  const ZERO = "0x0000000000000000000000000000000000000000";

  test("a mint of the token gives its receiver", () => {
    const logs = [
      { address: CONTRACT, topics: [TRANSFER, topic(ZERO), topic(B2), token(7)] },
      {
        address: CONTRACT.toUpperCase().replace("0X", "0x"),
        topics: [TRANSFER, topic(ZERO), topic(B), token(25012650)],
      },
    ];
    expect(mintedTo(logs, CONTRACT, "25012650")).toBe(B);
  });

  test("a plain transfer of the token, or a mint on another contract, is no mint", () => {
    const logs = [
      { address: CONTRACT, topics: [TRANSFER, topic(A), topic(B), token(7)] },
      { address: A2, topics: [TRANSFER, topic(ZERO), topic(B), token(7)] },
      { address: CONTRACT, topics: [TRANSFER, topic(ZERO), topic(B), token(8)] },
    ];
    expect(mintedTo(logs, CONTRACT, "7")).toBeNull();
  });
});

describe("judgeRemint", () => {
  const baseOf = new Map([[A, B]]);

  test("the owner's entry naming the receiver confirms the pair", () => {
    expect(judgeRemint({ chainOwner: A.toUpperCase(), receiver: B }, baseOf, reserved)).toBe(
      "pair-confirmed",
    );
  });

  test("an entry naming another wallet differs", () => {
    expect(judgeRemint({ chainOwner: A, receiver: B2 }, baseOf, reserved)).toBe("pair-differs");
  });

  test("no entry, the spin address and no owner are set apart", () => {
    expect(judgeRemint({ chainOwner: A2, receiver: B2 }, baseOf, reserved)).toBe("unmapped");
    expect(judgeRemint({ chainOwner: SPIN, receiver: B }, baseOf, reserved)).toBe("reserved");
    expect(judgeRemint({ chainOwner: null, receiver: B }, baseOf, reserved)).toBe("unread");
  });
});

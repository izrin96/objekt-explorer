import { describe, expect, test } from "bun:test";

import { checkOnlineManualAnchor, onlineAnchors } from "./online-anchors";

const PRE = "2026-01-01T00:00:00Z";
const POST = "2026-07-01T00:00:00Z";
const AT = "2026-11-18T00:00:00Z";

const row = (id: number, mintedAt = POST) => ({ id: String(id), mintedAt });
const read = (tokenId: number, objektNo: number) => ({ tokenId, objektNo, observedAt: AT });
const rows = [row(10, PRE), row(11), row(12), row(13), row(14)];

describe("onlineAnchors", () => {
  test("keeps reads of post-cutoff tokens in token order", () => {
    expect(onlineAnchors([read(13, 30), read(11, 20)], rows, false, [])).toEqual({
      anchors: [
        { tokenId: "11", serial: 20 },
        { tokenId: "13", serial: 30 },
      ],
      conflicts: [],
      refused: [],
    });
  });

  test("refuses a token not among the rows", () => {
    const result = onlineAnchors([read(99, 5), read(12, 7)], rows, false, []);
    expect(result.anchors).toEqual([{ tokenId: "12", serial: 7 }]);
    expect(result.refused).toEqual([
      { tokenId: 99, objektNo: 5, reason: "not found in the collection" },
    ]);
  });

  test("refuses a pre-cutoff token", () => {
    expect(onlineAnchors([read(10, 5)], rows, false, []).refused).toHaveLength(1);
  });

  test("refuses the head serial 0", () => {
    const allPost = [row(1), row(2), row(3)];
    const result = onlineAnchors([read(1, 1), read(2, 4)], allPost, true, []);
    expect(result.anchors).toEqual([{ tokenId: "2", serial: 4 }]);
    expect(result.refused.map((r) => r.tokenId)).toEqual([1]);
  });

  test("a read lower than an earlier one leaves out every read as a conflict", () => {
    const result = onlineAnchors([read(11, 120), read(13, 110), read(14, 200)], rows, false, []);
    expect(result.anchors).toEqual([]);
    expect(result.conflicts).toEqual([
      { tokenId: 11, objektNo: 120, pinnedSerial: null },
      { tokenId: 13, objektNo: 110, pinnedSerial: null },
      { tokenId: 14, objektNo: 200, pinnedSerial: null },
    ]);
  });

  test("equal serials agree", () => {
    const result = onlineAnchors([read(11, 124), read(12, 124)], rows, false, []);
    expect(result.conflicts).toEqual([]);
    expect(result.anchors).toHaveLength(2);
  });

  test("a manual anchor outranks a read on its token and anchors beside the others", () => {
    const result = onlineAnchors([read(11, 20), read(13, 30)], rows, false, [
      { tokenId: 11, serial: 18 },
    ]);
    expect(result.anchors).toEqual([
      { tokenId: "11", serial: 18 },
      { tokenId: "13", serial: 30 },
    ]);
    expect(result.conflicts).toEqual([]);
  });

  test("a read running backwards against a manual anchor is left out, the manual anchor kept", () => {
    const result = onlineAnchors([read(13, 5)], rows, false, [{ tokenId: 11, serial: 18 }]);
    expect(result.anchors).toEqual([{ tokenId: "11", serial: 18 }]);
    expect(result.conflicts).toEqual([{ tokenId: 13, objektNo: 5, pinnedSerial: null }]);
  });

  test("refuses a manual anchor on a pre-cutoff token", () => {
    const result = onlineAnchors([], rows, false, [{ tokenId: 10, serial: 3 }]);
    expect(result.anchors).toEqual([]);
    expect(result.refused.map((r) => r.tokenId)).toEqual([10]);
  });
});

describe("checkOnlineManualAnchor", () => {
  const numbered = (list: { id: string; mintedAt: string }[], preSerial = 0) =>
    list.map((r) => ({ ...r, serial: Date.parse(r.mintedAt) < Date.parse(POST) ? preSerial : 0 }));

  test("accepts a post-cutoff token", () => {
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 12, serial: 9 }, []),
    ).toBeNull();
  });

  test("refuses a serial below 1, a missing token, a pre-cutoff token and the head", () => {
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 12, serial: 0 }, []),
    ).toContain("below 1");
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 99, serial: 3 }, []),
    ).toContain("not found");
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 10, serial: 3 }, []),
    ).toContain("before the v1 cutoff");
    const allPost = [row(1), row(2)];
    expect(
      checkOnlineManualAnchor(numbered(allPost), true, { tokenId: 1, serial: 1 }, []),
    ).toContain("head serial 0");
  });

  test("refuses one that runs backwards against another manual anchor, not one it replaces", () => {
    const stored = [{ tokenId: 11, serial: 50 }];
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 13, serial: 40 }, stored),
    ).toContain("backwards");
    expect(
      checkOnlineManualAnchor(numbered(rows), false, { tokenId: 11, serial: 40 }, stored),
    ).toBeNull();
  });

  test("refuses a serial at or below the highest pre-cutoff serial", () => {
    expect(
      checkOnlineManualAnchor(numbered(rows, 400), false, { tokenId: 12, serial: 37 }, []),
    ).toContain("highest pre-cutoff serial 400");
    expect(
      checkOnlineManualAnchor(numbered(rows, 400), false, { tokenId: 12, serial: 401 }, []),
    ).toBeNull();
  });
});

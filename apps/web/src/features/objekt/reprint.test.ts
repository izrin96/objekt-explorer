import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";

import { asReprint, isReprint, sameVersion, stackFront, versionOf } from "./reprint";

const collection = { id: "c", slug: "atom01-jiwoo-107z" } as ValidObjekt;
const original = { ...collection, id: "12" };
const reprint = { ...collection, id: "1270", reprint: true } as ValidObjekt;

describe("stackFront", () => {
  test("a mixed stack opens without the mark, whichever copy comes first", () => {
    expect(isReprint(stackFront([reprint, original])!)).toBe(false);
    expect(isReprint(stackFront([original, reprint])!)).toBe(false);
    expect(stackFront([reprint, original])!.id).toBe("1270");
  });

  test("a stack of reprints keeps it", () => {
    expect(stackFront([reprint, reprint])).toBe(reprint);
    expect(stackFront([])).toBeUndefined();
  });
});

test("asReprint gives the same object each time and leaves the collection alone", () => {
  expect(asReprint(collection, true)).toBe(asReprint(collection, true)!);
  expect(isReprint(collection)).toBe(false);
  expect(asReprint(collection, undefined)).toBe(collection);
});

describe("versionOf", () => {
  const version = (fields: object) => versionOf({ ...collection, ...fields } as ValidObjekt);

  test("a copy is a reprint when marked, and an original when not", () => {
    expect(version({ serial: 1270, transferable: true, reprint: true })).toBe("reprint");
    expect(version({ serial: 12, transferable: true })).toBe("original");
  });

  test("an entry that hides its serial still has a version", () => {
    expect(version({ entryId: 1, transferable: true, reprint: true })).toBe("reprint");
    expect(version({ entryId: 2, transferable: false })).toBe("original");
  });

  test("a row that is no copy has none", () => {
    expect(versionOf(collection)).toBeNull();
    expect(version({ copies: 3, minSerial: 12 })).toBeNull();
  });
});

test("sameVersion keeps an opened reprint's drawer free of the original in a set", () => {
  const loose = { ...reprint, transferable: true } as ValidObjekt;
  const inSet = { ...original, transferable: true } as ValidObjekt;
  expect(sameVersion([loose, inSet], loose)).toEqual([loose]);
  expect(sameVersion([loose, inSet], inSet)).toEqual([inSet]);
});

describe("an entry its list's owner marked", () => {
  const entry = (version?: "original" | "reprint") =>
    ({ ...collection, ...(version && { version }) }) as ValidObjekt;

  test("is a reprint only when marked RS", () => {
    expect(isReprint(entry("reprint"))).toBe(true);
    expect(isReprint(entry("original"))).toBe(false);
    expect(isReprint(entry())).toBe(false);
  });

  test("says its version, and nothing when its owner said none", () => {
    expect(versionOf(entry("reprint"))).toBe("reprint");
    expect(versionOf(entry("original"))).toBe("original");
    expect(versionOf(entry())).toBeNull();
  });

  test("a mixed stack opens without the mark, a stack of RS keeps it", () => {
    const rs = entry("reprint");
    for (const other of [entry("original"), entry()]) {
      const front = stackFront([rs, other])!;
      expect(isReprint(front)).toBe(false);
      expect(versionOf(front)).toBeNull();
    }
    expect(stackFront([rs, rs])).toBe(rs);
  });
});

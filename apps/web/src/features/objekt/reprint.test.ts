import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";

import { asReprint, isReprint, stackFront } from "./reprint";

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

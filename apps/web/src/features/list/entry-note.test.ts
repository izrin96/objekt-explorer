import { describe, expect, test } from "bun:test";

import { joinedNotes, noteUnchanged, notesDiffer, startNote } from "./entry-note";

const entry = (entryId: number, note: string | null) => ({ entryId, note });

describe("joinedNotes", () => {
  test("lists each distinct note once, in the order the entries were added", () => {
    const entries = [entry(41, null), entry(30, "sealed"), entry(12, "small dent")];
    expect(joinedNotes(entries)).toBe("small dent\nsealed");
    expect(joinedNotes([entry(1, "sealed"), entry(2, " sealed ")])).toBe("sealed");
  });

  test("is null when none has a note", () => {
    expect(joinedNotes([entry(1, null), entry(2, "  ")])).toBeNull();
  });
});

describe("Set note", () => {
  const differing = [entry(30, "sealed"), entry(12, "small dent")];
  const partly = [entry(1, null), entry(2, "sealed")];
  const same = [entry(1, "sealed"), entry(2, "sealed")];

  test("starts with the note of the one added first that has any", () => {
    expect(startNote(differing)).toBe("small dent");
    expect(startNote(partly)).toBe("sealed");
    expect(startNote([entry(1, null)])).toBe("");
  });

  test("says when they differ, or only some have one", () => {
    expect(notesDiffer(differing)).toBe(true);
    expect(notesDiffer(partly)).toBe(true);
    expect(notesDiffer(same)).toBe(false);
  });

  test("can save only a change", () => {
    expect(noteUnchanged(same, "sealed ")).toBe(true);
    expect(noteUnchanged(same, "")).toBe(false);
    expect(noteUnchanged([entry(1, null)], "  ")).toBe(true);
    expect(noteUnchanged(differing, "small dent")).toBe(false);
  });
});

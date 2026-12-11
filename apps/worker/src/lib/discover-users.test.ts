import { describe, expect, test } from "bun:test";

import { createKnownUsers } from "./discover-users";

const rows = [
  { address: "0xAAA", nickname: "alice", cosmoId: 1 },
  { address: "0xbbb", nickname: "bob", cosmoId: 2 },
  { address: "0xccc", nickname: "carol", cosmoId: null },
  { address: "0xddd", nickname: null, cosmoId: null },
];

describe("createKnownUsers", () => {
  test("a cached account at the same wallet is written, so a rename lands", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 1, address: "0xaaa", nickname: "alice2" })).toBe("write");
  });

  test("a cached account Cosmo shows at another wallet is left alone", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 1, address: "0xeee", nickname: "alice" })).toBe("moved");
  });

  test("a new account with a free name is written", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 9, address: "0xfff", nickname: "frank" })).toBe("write");
  });

  test("a new id for the row that already holds the name is written", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 3, address: "0xCCC", nickname: "Carol" })).toBe("write");
  });

  test("a new id whose name sits on a row with no id at another wallet is left alone", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 3, address: "0xeee", nickname: "carol" })).toBe("name-held");
  });

  test("a new id whose name sits on another account's row is written", () => {
    const known = createKnownUsers(rows);
    expect(known.judge({ cosmoId: 9, address: "0xfff", nickname: "bob" })).toBe("write");
  });

  test("an accepted rename frees the old name for a later account in the same run", () => {
    const known = createKnownUsers(rows);
    known.accept({ cosmoId: 3, address: "0xccc", nickname: "carol2" });
    expect(known.judge({ cosmoId: 9, address: "0xfff", nickname: "carol" })).toBe("write");
    expect(known.hasId(3)).toBe(true);
  });

  test("accepting a name takes it, and the id, off its old row", () => {
    const known = createKnownUsers(rows);
    known.accept({ cosmoId: 9, address: "0xfff", nickname: "bob" });
    expect(known.hasId(2)).toBe(false);
    expect(known.judge({ cosmoId: 2, address: "0xbbb", nickname: "bobby" })).toBe("write");
  });

  test("reports the highest cached id and how many are cached", () => {
    const known = createKnownUsers(rows);
    expect(known.maxId).toBe(2);
    expect(known.size).toBe(2);
  });
});

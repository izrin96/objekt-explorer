import { expect, test } from "bun:test";

import { newestSeasonsFirst } from "./season-order";

const tripleS = ["Atom01", "Binary01", "Atom02"];
const artms = ["Atom01", "Binary01", "Atom02", "Binary02"];
const idntt = ["Spring25", "Summer25"];

test("keeps the artists in order, the newest season of each first", () => {
  expect(newestSeasonsFirst([tripleS, idntt])).toEqual([
    "Atom02",
    "Binary01",
    "Atom01",
    "Summer25",
    "Spring25",
  ]);
});

test("puts a season only the second artist of a pair has reached on top of both", () => {
  expect(newestSeasonsFirst([tripleS, artms, idntt])).toEqual([
    "Binary02",
    "Atom02",
    "Binary01",
    "Atom01",
    "Summer25",
    "Spring25",
  ]);
});

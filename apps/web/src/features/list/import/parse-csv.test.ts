import { describe, expect, test } from "bun:test";

import { parseCsv } from "./parse-csv";

describe("parseCsv", () => {
  test("quoted cells hold delimiters, doubled quotes and line breaks", () => {
    expect(parseCsv('a,b\n"1,2","say ""hi""\r\nthen\nbye\r."')).toEqual([
      ["a", "b"],
      ["1,2", 'say "hi"\r\nthen\nbye\r.'],
    ]);
  });

  test("a quote inside an unquoted cell is text", () => {
    expect(parseCsv("a,b\n5'6\",x")).toEqual([
      ["a", "b"],
      ["5'6\"", "x"],
    ]);
  });

  test("CRLF, LF and a lone CR end a record", () => {
    expect(parseCsv("a\r\nb\nc\rd")).toEqual([["a"], ["b"], ["c"], ["d"]]);
  });

  test("a blank line stays a record; the final line break adds none", () => {
    expect(parseCsv("a,b\n\n1,2\n")).toEqual([["a", "b"], [""], ["1", "2"]]);
    expect(parseCsv("a\r\n1\r\n\r\n")).toEqual([["a"], ["1"], [""]]);
  });

  test("empty cells, the last one and a quoted one included", () => {
    expect(parseCsv('a,b,c\n,,\n""')).toEqual([["a", "b", "c"], ["", "", ""], [""]]);
    expect(parseCsv("a,b,")).toEqual([["a", "b", ""]]);
  });

  test("an empty text has no records", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("\uFEFF")).toEqual([]);
  });

  test("a leading BOM is dropped", () => {
    expect(parseCsv('\uFEFF"a",b')).toEqual([["a", "b"]]);
  });

  test.each([",", ";", "\t"])("the delimiter %j is read from the header", (d) => {
    expect(parseCsv(`a${d}b${d}c\n1${d}2${d}3`)).toEqual([
      ["a", "b", "c"],
      ["1", "2", "3"],
    ]);
  });

  test("delimiters in quoted headers and in later records don't count", () => {
    expect(parseCsv('"a,b,c,d";e\n1;2,3,4,5')).toEqual([
      ["a,b,c,d", "e"],
      ["1", "2,3,4,5"],
    ]);
    expect(parseCsv('a;"x "",,,"" y";b')).toEqual([["a", 'x ",,," y', "b"]]);
    expect(parseCsv('"a\n,,,";b;c')).toEqual([["a\n,,,", "b", "c"]]);
  });

  test("one column reads with no delimiter", () => {
    expect(parseCsv("collection_id\nAtom01 JinSoul 101Z")).toEqual([
      ["collection_id"],
      ["Atom01 JinSoul 101Z"],
    ]);
  });
});

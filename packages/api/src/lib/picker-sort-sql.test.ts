import { describe, expect, test } from "bun:test";

import { sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

import {
  collectionNoAfter,
  collectionNoOrder,
  groupedAfter,
  groupedOrder,
  isNotIn,
} from "./picker-sort-sql";

const render = (q: ReturnType<typeof collectionNoOrder>) => {
  const { sql: text, params } = new PgDialect().sqlToQuery(q);
  return { text: text.replace(/\s+/g, " "), params };
};
const cols = {
  no: sql.raw("c.no"),
  rank: sql.raw("c.rank"),
  received: sql.raw("g.received"),
  slug: sql.raw("c.slug"),
};

describe("collectionNoOrder", () => {
  test("number by code unit, roster rank, then newest received and slug descending", () => {
    expect(render(collectionNoOrder(cols))).toEqual({
      text: 'c.no COLLATE "C" ASC, c.rank ASC, g.received DESC, c.slug DESC',
      params: [],
    });
  });
});

describe("collectionNoAfter", () => {
  test("keeps what sorts after the cursor, binding each value", () => {
    const cursor = {
      sort: "collectionNo" as const,
      no: "101Z",
      rank: 3,
      receivedAt: "2026-10-17 00:00:00.123456+00",
      slug: "atom01-seoyeon-101z",
    };
    expect(render(collectionNoAfter(cols, cursor))).toEqual({
      text: '(c.no COLLATE "C" > $1::text OR (c.no COLLATE "C" = $2::text AND (c.rank > $3::int OR (c.rank = $4::int AND (g.received, c.slug) < ($5::timestamptz, $6::text)))))',
      params: ["101Z", "101Z", 3, 3, cursor.receivedAt, cursor.slug],
    });
  });
});

describe("a grouped read", () => {
  const first = ["atom01-seoyeon-101z", "atom01-jiwoo-101z"];
  const outside = isNotIn(cols.slug, first);
  const receivedAt = "2026-10-17 00:00:00.123456+00";
  const byNo = collectionNoAfter(cols, {
    sort: "collectionNo",
    no: "101Z",
    rank: 3,
    receivedAt,
    slug: "atom01-seoyeon-101z",
  });
  const newest = sql`(${cols.received}, ${cols.slug}) < (${receivedAt}::timestamptz, ${"x"}::text)`;
  const newestText = "(g.received, c.slug) < ($2::timestamptz, $3::text)";
  const byNoText =
    '(c.no COLLATE "C" > $2::text OR (c.no COLLATE "C" = $3::text AND (c.rank > $4::int OR (c.rank = $5::int AND (g.received, c.slug) < ($6::timestamptz, $7::text)))))';

  test("sorts the group first, under either sort, binding its collections as one array", () => {
    expect(render(groupedOrder(outside, collectionNoOrder(cols)))).toEqual({
      text: 'c.slug <> ALL($1::text[]), c.no COLLATE "C" ASC, c.rank ASC, g.received DESC, c.slug DESC',
      params: [first],
    });
    expect(render(groupedOrder(outside, sql`${cols.received} desc, ${cols.slug} desc`))).toEqual({
      text: "c.slug <> ALL($1::text[]), g.received desc, c.slug desc",
      params: [first],
    });
  });

  test("after a by-hand cursor come the rest of that group and all of the rule group", () => {
    expect(render(groupedAfter(outside, false, byNo)).text).toBe(
      `(c.slug <> ALL($1::text[]) OR ${byNoText})`,
    );
    expect(render(groupedAfter(outside, false, newest)).text).toBe(
      `(c.slug <> ALL($1::text[]) OR ${newestText})`,
    );
  });

  test("after a rule cursor comes the rest of the rule group", () => {
    expect(render(groupedAfter(outside, true, byNo)).text).toBe(
      `(c.slug <> ALL($1::text[]) AND ${byNoText})`,
    );
    expect(render(groupedAfter(outside, true, newest)).text).toBe(
      `(c.slug <> ALL($1::text[]) AND ${newestText})`,
    );
  });

  test("without a group, the order and the cursor test are untouched", () => {
    expect(render(groupedOrder(null, collectionNoOrder(cols)))).toEqual(
      render(collectionNoOrder(cols)),
    );
    expect(render(groupedAfter(null, undefined, byNo))).toEqual(render(byNo));
    expect(render(groupedAfter(null, true, newest))).toEqual(render(newest));
  });
});

import { expect, test } from "bun:test";

import { PgDialect } from "drizzle-orm/pg-core";

import { collectionIdIn, isExtra } from "./picker-extras-sql";

test("an extra is two or more transferable copies over all the addresses", () => {
  const { sql: text, params } = new PgDialect().sqlToQuery(isExtra(["0xa", "0xb"]));
  expect({ text: text.replace(/\s+/g, " "), params }).toEqual({
    text: '"objekt"."collection_id" in (select "collection_id" from "objekt" "held" where (("held"."owner" in ($1, $2)) and ("held"."transferable" = $3)) group by "held"."collection_id" having count(*) >= 2)',
    params: ["0xa", "0xb", true],
  });
});

test("ids read beforehand are one array, and none of them keeps nothing", () => {
  const { sql: text, params } = new PgDialect().sqlToQuery(collectionIdIn([]));
  expect({ text, params }).toEqual({
    text: '"objekt"."collection_id" = ANY($1::uuid[])',
    params: [[]],
  });
});

import { expect, test } from "bun:test";

import { templateCsv } from "./template";

test("the template has the columns that fit the list", () => {
  expect(templateCsv({ listType: "general", isProfileBind: false })).toBe("collection_id,note");
  expect(templateCsv({ listType: "want", isProfileBind: false })).toBe(
    "collection_id,note,ratio,version",
  );
  expect(templateCsv({ listType: "have", isProfileBind: true })).toBe(
    "collection_id,serial,note,ratio",
  );
  expect(templateCsv({ listType: "sale", isProfileBind: true })).toBe(
    "collection_id,serial,price,is_qyop,note",
  );
  expect(templateCsv({ listType: "sale", isProfileBind: false })).toBe(
    "collection_id,price,is_qyop,note,version",
  );
});

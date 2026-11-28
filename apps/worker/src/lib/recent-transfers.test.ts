import { describe, expect, test } from "bun:test";

import { createRecentTransfers } from "./recent-transfers";

const t = (tokenId: string, from = "0xa", to = "0xb") => ({ hash: "0x1", tokenId, from, to });

describe("createRecentTransfers", () => {
  test("drops a transfer published again within the window", () => {
    const fresh = createRecentTransfers(1000);
    expect(fresh([t("1"), t("2")], 0)).toEqual([t("1"), t("2")]);
    expect(fresh([t("1"), t("3")], 500)).toEqual([t("3")]);
  });

  test("lets it through again once the window has passed", () => {
    const fresh = createRecentTransfers(1000);
    fresh([t("1")], 0);
    expect(fresh([t("1")], 1000)).toEqual([t("1")]);
  });

  test("keeps a token moving twice in one transaction", () => {
    const fresh = createRecentTransfers(1000);
    expect(fresh([t("1", "0xa", "0xb"), t("1", "0xb", "0xc")], 0)).toHaveLength(2);
  });

  test("drops a duplicate inside one batch", () => {
    const fresh = createRecentTransfers(1000);
    expect(fresh([t("1"), t("1")], 0)).toEqual([t("1")]);
  });
});

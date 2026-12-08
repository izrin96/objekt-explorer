import { expect, test } from "bun:test";

import { explorerTxUrl } from "./explorer";

test("a transaction before the freeze opens Abstract's explorer", () => {
  expect(explorerTxUrl("0xabc", "2026-11-20T10:00:00Z")).toBe("https://abscan.org/tx/0xabc");
  expect(explorerTxUrl("0xabc", "2026-12-07T00:59:59Z")).toBe("https://abscan.org/tx/0xabc");
});

test("a transaction at or after the freeze opens Base's explorer", () => {
  expect(explorerTxUrl("0xabc", "2026-12-07T01:00:00Z")).toBe("https://basescan.org/tx/0xabc");
  expect(explorerTxUrl("0xabc", "2026-12-20T10:00:00Z")).toBe("https://basescan.org/tx/0xabc");
});

test("a transaction with no known time opens the current chain's explorer", () => {
  expect(explorerTxUrl("0xabc", null)).toBe("https://basescan.org/tx/0xabc");
});

import { describe, test } from "bun:test";

import type { TradePayload } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { check } from "@/test/check";

import { tradeNotificationText } from "./format";

describe("tradeNotificationText, leg_verified", () => {
  const text = (sender?: TradePayload["sender"]) =>
    tradeNotificationText(
      fromPartial<TradePayload>({ event: "leg_verified", ...(sender ? { sender } : {}) }),
      "binary.bin",
    );

  test("names the sender from the reader's side", () => {
    check(text("you")).toBe("Your transfer to binary.bin is verified");
    check(text("partner")).toBe("binary.bin's transfer is verified");
  });

  test("names neither without a sender", () => {
    check(text()).toBe("A transfer in your trade with binary.bin is verified");
  });
});

import { describe, test } from "bun:test";

import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import { buyLabel } from "./buy-label";

describe("buyLabel", () => {
  test("names one price as list prices are shown", () => {
    check(buyLabel({ amount: 6, currency: "USD" })).toBe(
      m.trade_buy_for({ price: formatCurrency(6, "USD") }),
    );
  });

  test("asks for a price when there is no single one", () => {
    check(buyLabel(null)).toBe(m.trade_buy_name_price());
  });

  test("asks for a price at 0, which can't be sent", () => {
    check(buyLabel({ amount: 0, currency: "USD" })).toBe(m.trade_buy_name_price());
  });

  test("offers to buy when the price isn't known", () => {
    check(buyLabel(undefined)).toBe(m.trade_buy_offer());
  });
});

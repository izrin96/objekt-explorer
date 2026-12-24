import { expect, test } from "bun:test";

import { currencyDigits } from "./currency";

test("a currency without decimals gives 0, by its code or an alias", () => {
  expect(currencyDigits("KRW")).toBe(0);
  expect(currencyDigits("WON")).toBe(0);
});

test("USD gives 2", () => {
  expect(currencyDigits("USD")).toBe(2);
});

test("an unknown code gives 2", () => {
  expect(currencyDigits("CHN")).toBe(2);
  expect(currencyDigits("not a code")).toBe(2);
});

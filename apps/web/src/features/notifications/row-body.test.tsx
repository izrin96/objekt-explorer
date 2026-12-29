import { describe, expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { PARTNER_TOKEN } from "./headline";
import { Headline } from "./row-body";

const read = (text: string) =>
  renderToStaticMarkup(<Headline text={text} partner="mia" unread />).replaceAll(/<[^>]+>/g, "");

describe("Headline", () => {
  test("fills the name in where Korean and Japanese put it", () => {
    expect(read(`거래: ${PARTNER_TOKEN}님이 기다리고 있습니다`)).toBe(
      "거래: mia님이 기다리고 있습니다",
    );
  });

  test("fills in every name of a text that has two", () => {
    expect(read(`${PARTNER_TOKEN}님과의 거래: ${PARTNER_TOKEN}님의 #12`)).toBe(
      "mia님과의 거래: mia님의 #12",
    );
  });

  test("leaves a text with no name as it is", () => {
    expect(read("Offer expired")).toBe("Offer expired");
  });
});

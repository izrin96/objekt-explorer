import { describe, expect, test } from "bun:test";

import type { CandidateItem, PerList } from "@repo/api/schemas/offer";

import { markKept } from "@/features/offers/kept";
import { type OfferPick, toPick } from "@/features/offers/pick";
import { m } from "@/paraglide/messages";

import { anyAvailable, offerInput, pickFlags, pickProblem, resolveGetAsks } from "./draft";
import { postProblem } from "./post-choice";
import { itemsOnList, liveWithOffered, pickOnPost } from "./post-items";

const SLUG = "seoyeon-204z";
const OFF = { on: false, amount: null, currency: "USD", payer: "from" } as const;

const item = (objektId: string | null, over: Partial<CandidateItem> = {}): CandidateItem => ({
  collectionSlug: SLUG,
  objektId,
  serial: objektId === null ? null : Number(objektId),
  serialEstimated: false,
  transferable: true,
  reserved: false,
  inOpenOffer: [],
  listSlug: "doubles",
  copies: null,
  bySerial: false,
  ...over,
});
const anyItem = (copies: number, hidden: number) => item(null, { copies, hidden });
const ask = (over: Partial<OfferPick> = {}): OfferPick => ({
  key: `any:${SLUG}`,
  collectionSlug: SLUG,
  objektId: null,
  serial: null,
  listSlug: "doubles",
  flags: null,
  ...over,
});

function builderOn(
  post: string,
  get: OfferPick[],
  { items, perList }: { items: CandidateItem[]; perList?: PerList },
  offered: ReadonlySet<string> = new Set(),
) {
  const live = liveWithOffered(items, itemsOnList(items, perList, post), offered);
  const shown = resolveGetAsks(get, items, perList).map((pick) =>
    pickOnPost(markKept(pick, offered), live, post),
  );
  const problemOf = (pick: OfferPick) =>
    postProblem(pick, true, post, live) ??
    pickProblem("get", pick, {
      get: shown,
      live,
      their: { items, perList },
      nameOf: () => "SeoYeon 204Z",
    });
  return {
    shown,
    keys: shown.map((pick) => pick.key),
    problems: shown.map(problemOf),
    left: shown.map((pick) => anyAvailable(pick, shown, live)),
    flags: shown.map((pick) => pickFlags(pick, live)),
    sent: offerInput({ conversationId: 7 }, { give: [], get: shown, topup: OFF, note: "" }).get,
  };
}

describe("ratios on a post with its own", () => {
  const items = [item("12", { ratio: 10 }), item("40"), anyItem(2, 0)];
  const pick = (objektId: string, over: Partial<OfferPick> = {}) =>
    ask({ key: objektId, objektId, ...over });

  test("a pick carries its own ratio, one that follows the post none", () => {
    const { shown } = builderOn("doubles", [pick("12"), pick("40", { ratio: 3 })], { items });
    expect(shown.map(({ ratio }) => ratio)).toEqual([10, undefined]);
  });

  test("a kept objekt carries none, whatever the post says of it", () => {
    const get = [pick("12", { kept: true, ratio: 10 })];
    const { shown } = builderOn("doubles", get, { items }, new Set(["12"]));
    expect(shown[0]).not.toHaveProperty("ratio");
  });
});

describe("itemsOnList", () => {
  const other = item("7", { collectionSlug: "hyerin-301z" });
  const items = [anyItem(3, 1), item("12", { ratio: 2, reserved: true }), other, item("40")];
  const perList: PerList = {
    doubles: { [SLUG]: { shown: [{ objektId: "12", ratio: 2 }], any: null } },
    spares: {
      [SLUG]: {
        shown: [{ objektId: "40", ratio: 3 }, { objektId: "12" }],
        any: { copies: 2, hidden: 0, bySerial: true, ratio: 3 },
      },
    },
  };

  test("the post's copies in its order, with its ratio, keeping each copy's flags", () => {
    const shown = itemsOnList(items, perList, "spares");
    expect(shown.map((i) => i.objektId)).toEqual([null, "40", "12", "7"]);
    expect(shown[0]).toMatchObject({
      listSlug: "spares",
      copies: 2,
      hidden: 0,
      bySerial: true,
      ratio: 3,
    });
    expect(shown[1]).toMatchObject({ listSlug: "spares", ratio: 3 });
    expect(shown[2]).toMatchObject({ listSlug: "spares", reserved: true });
    expect(shown[2]!.ratio).toBeUndefined();
    expect(shown[3]).toBe(other);
  });

  test("a post with no copy left has no any-serial item", () => {
    expect(itemsOnList(items, perList, "doubles").map((i) => i.objektId)).toEqual(["12", "7"]);
  });

  test("with no post, no perList, or a post without the collection, items stay as they are", () => {
    expect(itemsOnList(items, perList, null)).toBe(items);
    expect(itemsOnList(items, undefined, "spares")).toBe(items);
    expect(itemsOnList(items, perList, "extras")).toBe(items);
  });
});

describe("copies and counts of the chosen post", () => {
  const hiddenBoth = (spares: number) => ({
    items: [anyItem(2 + spares, 2 + spares)],
    perList: {
      doubles: { [SLUG]: { shown: [], any: { copies: 2, hidden: 2, bySerial: false } } },
      spares: {
        [SLUG]: {
          shown: [],
          any: spares === 0 ? null : { copies: spares, hidden: spares, bySerial: false },
        },
      },
    },
  });
  const [picked] = itemsOnList(hiddenBoth(1).items, hiddenBoth(1).perList, "spares").map(toPick);

  test("Any serial counts one post", () => {
    const on = builderOn("spares", [picked!], hiddenBoth(1));
    expect(on.left).toEqual([1]);
    expect(on.problems).toEqual([null]);
    expect(builderOn("spares", [{ ...picked!, count: 2 }], hiddenBoth(1)).problems).toEqual([
      m.offer_flag_too_many({ count: "1" }),
    ]);
  });

  test("The post's last copy goes: blocked there, and sent from doubles once Offer on is doubles", () => {
    expect(builderOn("spares", [picked!], hiddenBoth(0)).problems).toEqual([
      m.offer_flag_not_listed(),
    ]);
    const on = builderOn("doubles", [picked!], hiddenBoth(0));
    expect(on.problems).toEqual([null]);
    expect(on.left).toEqual([2]);
    expect(on.sent).toEqual([{ collectionSlug: SLUG, objektId: undefined, listSlug: "doubles" }]);
  });

  const shared = {
    items: [anyItem(2, 0), item("12", { ratio: 2 }), item("40", { ratio: 2 })],
    perList: {
      doubles: {
        [SLUG]: {
          shown: [
            { objektId: "12", ratio: 2 },
            { objektId: "40", ratio: 2 },
          ],
          any: { copies: 2, hidden: 0, bySerial: false, ratio: 2 },
        },
      },
      spares: {
        [SLUG]: {
          shown: [{ objektId: "12", ratio: 3 }],
          any: { copies: 1, hidden: 0, bySerial: false, ratio: 3 },
        },
      },
    },
  };
  const without12: typeof shared = {
    ...shared,
    perList: {
      ...shared.perList,
      spares: {
        [SLUG]: { ...shared.perList.spares[SLUG]!, shown: [{ objektId: "40", ratio: 3 }] },
      },
    },
  };

  test("Changing to a post with the same copy: it stays, with that post's ratio", () => {
    const from = toPick(item("12", { ratio: 2 }));
    const on = builderOn("spares", [from], shared);
    expect(on.keys).toEqual(["12"]);
    expect(on.problems).toEqual([null]);
    expect(on.shown[0]).toMatchObject({ listSlug: "spares", ratio: 3 });
    expect(builderOn("doubles", [from], shared).shown[0]).toMatchObject({ ratio: 2 });
  });

  test("the same change, with no ratio asked there", () => {
    const { any: _any, ...rest } = shared.perList.spares[SLUG]!;
    const perList = {
      ...shared.perList,
      spares: { [SLUG]: { ...rest, any: null, shown: [{ objektId: "12" }] } },
    };
    const on = builderOn("spares", [toPick(item("12", { ratio: 2 }))], { ...shared, perList });
    expect(on.problems).toEqual([null]);
    expect(on.shown[0]!.ratio).toBeUndefined();
  });

  describe("a started ask", () => {
    test("stays #12 on spares with its ratio, and is the same pick back on doubles", () => {
      const start = builderOn("doubles", [ask()], shared);
      expect(start.keys).toEqual(["12"]);
      const on = builderOn("spares", [ask()], shared);
      expect(on.keys).toEqual(["12"]);
      expect(on.problems).toEqual([null]);
      expect(on.shown[0]).toMatchObject({ listSlug: "spares", ratio: 3 });
      expect(builderOn("doubles", [ask()], shared).shown).toEqual(start.shown);
    });

    test("is outlined as not on spares when spares does not show #12", () => {
      const on = builderOn("spares", [ask()], without12);
      expect(on.keys).toEqual(["12"]);
      expect(on.problems).toEqual(["other_post"]);
    });

    test("for 2 with one of its copies on spares: the other is outlined", () => {
      const on = builderOn("spares", [ask({ count: 2 })], shared);
      expect(on.keys).toEqual(["12", "40"]);
      expect(on.problems).toEqual([null, "other_post"]);
      expect(builderOn("doubles", [ask({ count: 2 })], shared).problems).toEqual([null, null]);
    });

    test("that stays any serial counts the chosen post's copies", () => {
      expect(builderOn("doubles", [ask()], hiddenBoth(1)).left).toEqual([2]);
      expect(builderOn("spares", [ask()], hiddenBoth(1)).left).toEqual([1]);
    });
  });

  test("a link pick with no ratio, on a list that hides serials, gets the post's", () => {
    const hidden = { items: [{ ...anyItem(1, 1), ratio: 2 }] };
    expect(builderOn("doubles", [ask()], hidden).shown[0]).toMatchObject({ ratio: 2 });
  });

  test("an any pick whose copies differ has no ratio, until a post where they agree", () => {
    const differ = {
      items: [anyItem(4, 4)],
      perList: {
        doubles: {
          [SLUG]: {
            shown: [],
            any: { copies: 2, hidden: 2, bySerial: false, ratioVaries: true as const },
          },
        },
        spares: { [SLUG]: { shown: [], any: { copies: 2, hidden: 2, bySerial: false, ratio: 2 } } },
      },
    };
    const [picked] = itemsOnList(differ.items, differ.perList, "spares").map(toPick);
    const mixed = builderOn("doubles", [picked!], differ).shown[0]!;
    expect(mixed.ratioVaries).toBe(true);
    expect(mixed.ratio).toBeUndefined();
    const agreed = builderOn("spares", [mixed], differ).shown[0]!;
    expect(agreed.ratio).toBe(2);
    expect(agreed.ratioVaries).toBeUndefined();
  });

  test("a kept pick has no ratio, also when it was picked back in the picker", () => {
    const offered = new Set(["12"]);
    for (const pick of [toPick(item("12", { ratio: 2 })), ask({ key: "12", ratioVaries: true })]) {
      const [shown] = builderOn("doubles", [{ ...pick, objektId: "12" }], shared, offered).shown;
      expect(shown).toMatchObject({ kept: true });
      expect(shown).not.toHaveProperty("ratio");
      expect(shown).not.toHaveProperty("ratioVaries");
    }
  });

  test("an objekt they offered keeps its flags on a post that does not show it", () => {
    const reserved = { ...without12, items: [item("12", { reserved: true }), item("40")] };
    const kept = ask({ key: "12", objektId: "12", listSlug: null, kept: true });
    const on = builderOn("spares", [kept], reserved, new Set(["12"]));
    expect(on.flags[0]).toMatchObject({ reserved: true });
    expect(on.problems).toEqual([m.offer_flag_reserved()]);
  });
});

import { describe, expect, test } from "bun:test";

import type { AddSource } from "@repo/api/schemas/list";
import { truncateAddress } from "@repo/lib/address";
import type { OwnedObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import type { AddableObjekt, AddTarget } from "./add-to-list-source";
import { addedToast, addHint, profileLabel } from "./add-to-list-text";

const ADDRESS = "0xAbCdEf0123456789aBcDeF0123456789AbCdEf01";

describe("profileLabel", () => {
  test("a named profile is @nickname", () => {
    check(profileLabel([{ address: ADDRESS, nickname: "nick" }], ADDRESS)).toBe("@nick");
  });

  test("the address matches in any letter case", () => {
    check(profileLabel([{ address: ADDRESS, nickname: "nick" }], ADDRESS.toLowerCase())).toBe(
      "@nick",
    );
  });

  test("a nickname equal to its own address is the truncated address", () => {
    const profiles = [{ address: ADDRESS, nickname: ADDRESS.toLowerCase() }];
    check(profileLabel(profiles, ADDRESS)).toBe(truncateAddress(ADDRESS));
  });

  test("an unknown address is the truncated address", () => {
    check(profileLabel([{ address: "0xother", nickname: "nick" }], ADDRESS)).toBe(
      truncateAddress(ADDRESS),
    );
  });

  test("a null or missing nickname is the truncated address", () => {
    check(profileLabel([{ address: ADDRESS, nickname: null }], ADDRESS)).toBe(
      truncateAddress(ADDRESS),
    );
    check(profileLabel([{ address: ADDRESS }], ADDRESS)).toBe(truncateAddress(ADDRESS));
  });
});

describe("addHint", () => {
  const collection = (slug: string) => fromPartial<AddableObjekt>({ id: slug, slug });
  const token = (slug: string, serial: number) =>
    fromPartial<OwnedObjekt>({
      id: `${slug}-${serial}`,
      slug,
      serial,
      tokenId: `${slug}-${serial}`,
    });

  const unowned: AddTarget = { objekts: [collection("a")] };
  const owned: AddTarget = { objekts: [collection("a"), token("b", 1)] };
  const profile = "@nick";
  const collections = { from: fromPartial<AddSource>({ type: "collections", slugs: ["a"] }) };
  const objekts = { from: fromPartial<AddSource>({ type: "objekts", tokenIds: ["a-1"] }) };
  const base = { target: unowned, profile, here: true, picking: false, source: null };

  test("an unbound list has no hint, whatever else is set", () => {
    const hint = addHint({
      ...base,
      target: owned,
      profile: null,
      here: false,
      picking: true,
      source: collections,
    });
    expect(hint).toBeNull();
  });

  test("not here, with an owned objekt: the profile adds its own copies", () => {
    check(addHint({ ...base, target: owned, here: false })).toBe(
      m.list_add_own_copies({ profile }),
    );
  });

  test("not here, with only unowned objekts: the profile adds every copy", () => {
    check(addHint({ ...base, here: false })).toBe(m.list_add_every_copy({ profile }));
  });

  test("picking a combined card with copies still to load says so", () => {
    const target = { ...owned, combined: true, copiesPartial: true };
    check(addHint({ ...base, target, picking: true })).toBe(m.list_add_copies_partial());
    const reprints = { ...target, oneVersion: true };
    check(addHint({ ...base, target: reprints, picking: true })).toBe(m.list_add_copies_loading());
  });

  test("picking otherwise gives the copies hint", () => {
    const combined = { ...owned, combined: true };
    check(addHint({ ...base, target: combined, picking: true })).toBe(m.list_add_copies_hint());
    const partial = { ...owned, copiesPartial: true };
    check(addHint({ ...base, target: partial, picking: true })).toBe(m.list_add_copies_hint());
    check(addHint({ ...base, target: owned, picking: true })).toBe(m.list_add_copies_hint());
  });

  test("picking with a refused copy leads with the reason and keeps the hint", () => {
    check(
      addHint({ ...base, target: owned, picking: true, copies: { total: 3, refused: 1 } }),
    ).toBe(`${m.actions_add_to_list_untransferable({ count: "1" })} · ${m.list_add_copies_hint()}`);
  });

  test("picking with every copy refused gives the reason and no untick hint", () => {
    check(
      addHint({ ...base, target: owned, picking: true, copies: { total: 1, refused: 1 } }),
    ).toBe(m.actions_add_to_list_untransferable({ count: "1" }));
  });

  test("here and not picking: a collections source adds every copy", () => {
    check(addHint({ ...base, source: collections })).toBe(m.list_add_every_copy({ profile }));
  });

  test("here and not picking: an objekts source or none has no hint", () => {
    expect(addHint({ ...base, source: objekts })).toBeNull();
    expect(addHint(base)).toBeNull();
  });
});

describe("addedToast", () => {
  const entry = (collectionId: string) => ({ collectionId });
  const profileName = (address: string) => `name:${address}`;
  const base = { listType: "general" as const, dropped: 0, owner: ADDRESS, profileName };
  const wants = { ...base, listType: "want" as const, owner: null };
  const none = { entries: [], skipped: 0, unowned: 0 };
  const unownedText = (count: string) =>
    m.actions_add_to_list_unowned({ count, profile: profileName(ADDRESS) });
  const skippedText = (count: string) => m.actions_add_to_list_skipped({ count });

  test("one entry is the single title, as a success", () => {
    const toast = addedToast({ ...none, entries: [entry("c1")] }, base);
    expect(toast.type).toBe("success");
    check(toast.title).toBe(m.actions_add_to_list_success_single({ collectionId: "c1" }));
  });

  test("several entries are the multiple title with their count", () => {
    const toast = addedToast({ ...none, entries: [entry("a"), entry("b"), entry("c")] }, base);
    expect(toast.type).toBe("success");
    check(toast.title).toBe(m.actions_add_to_list_success_multiple({ count: "3" }));
  });

  test("no entries is the nothing title, as info", () => {
    const toast = addedToast(none, base);
    expect(toast.type).toBe("info");
    check(toast.title).toBe(m.actions_add_to_list_nothing());
  });

  test("server unowned plus dropped is one unowned reason with the owner's name", () => {
    const names: string[] = [];
    const toast = addedToast(
      { ...none, unowned: 2 },
      {
        ...base,
        dropped: 1,
        profileName: (address) => {
          names.push(address);
          return profileName(address);
        },
      },
    );
    check(toast.description).toBe(unownedText("3"));
    expect(names).toEqual([ADDRESS]);
  });

  test("dropped alone still gives the unowned reason", () => {
    check(addedToast(none, { ...base, dropped: 2 }).description).toBe(unownedText("2"));
  });

  test("no owner drops the unowned reason", () => {
    const toast = addedToast({ ...none, unowned: 2 }, { ...base, owner: null });
    expect(toast.description).toBeUndefined();
  });

  test("only skipped gives that reason alone", () => {
    check(addedToast({ ...none, skipped: 4 }, base).description).toBe(skippedText("4"));
  });

  test("both reasons join with a middle dot, unowned first", () => {
    const toast = addedToast({ ...none, skipped: 4, unowned: 2 }, base);
    check(toast.description).toBe(`${unownedText("2")} · ${skippedText("4")}`);
  });

  test("untransferable follows unowned and precedes skipped", () => {
    const toast = addedToast({ ...none, skipped: 4, unowned: 2, untransferable: 1 }, base);
    check(toast.description).toBe(
      `${unownedText("2")} · ${m.actions_add_to_list_untransferable({ count: "1" })} · ${skippedText("4")}`,
    );
  });

  test("untransferable at 0 or absent gives no reason", () => {
    expect(addedToast({ ...none, untransferable: 0 }, base).description).toBeUndefined();
    expect(addedToast(none, base).description).toBeUndefined();
  });

  test("a want list that already holds everything points to Set count", () => {
    const toast = addedToast({ ...none, skipped: 1 }, wants);
    check(toast.title).toBe(m.actions_add_to_list_nothing());
    check(toast.description).toBe(`${skippedText("1")} · ${m.want_count_use_set()}`);
  });

  test("a grid's wants-only add does not, since Set count has nothing to add there", () => {
    const toast = addedToast({ ...none, skipped: 1 }, { ...wants, topUp: true });
    check(toast.description).toBe(skippedText("1"));
  });

  test("an add to a want list that adds some and skips some does not", () => {
    const toast = addedToast({ ...none, entries: [entry("a")], skipped: 1 }, wants);
    check(toast.description).toBe(skippedText("1"));
  });

  test("copies over the limit are counted, with the limit", () => {
    const toast = addedToast({ ...none, overLimit: 1 }, wants);
    check(toast.title).toBe(m.actions_add_to_list_nothing());
    check(toast.description).toBe(m.want_count_over_limit({ count: "1", max: "20" }));
  });

  test("Any turned into a version is told as changed, and is a success", () => {
    const toast = addedToast({ ...none, turned: 1 }, { ...wants, version: "reprint" });
    expect(toast.type).toBe("success");
    check(toast.title).toBe(m.want_version_success());
    check(toast.description).toBe(m.want_version_turned({ count: "1", version: "RS" }));
  });

  test("neither reason leaves the description undefined", () => {
    expect(addedToast(none, base).description).toBeUndefined();
  });
});

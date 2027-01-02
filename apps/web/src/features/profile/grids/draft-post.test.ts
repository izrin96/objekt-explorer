import { describe, expect, test } from "bun:test";

import type { ObjektVersion } from "@repo/lib/reprint";

import type { AddableObjekt } from "@/features/list/add-to-list-source";

import { type DraftCalls, type DraftInput, makeDraft, NoSparesLeftError } from "./draft-post";

const objekt = (slug: string, season: string) =>
  ({ slug, artist: "triples", season, onOffline: "online" }) as unknown as AddableObjekt;

const reprintable = objekt("cream01-seoyeon-104z", "Cream01");
const plain = objekt("atom02-seoyeon-107z", "Atom02");

const input = (version: ObjektVersion | null = null): DraftInput => ({
  address: "0xabc",
  listName: "Draft",
  tokenIds: ["1", "2", "3"],
  wants: [reprintable, plain],
  wantOnly: {
    counts: new Map([
      [reprintable.slug, 1],
      [plain.slug, 2],
    ]),
    version,
  },
});

type Step = "startHave" | "addHave" | "startWant" | "addWant" | "readLists" | "deletePost";

function fake({ fail = [] as Step[], added = 3, read = ["h", "w"] } = {}) {
  const log: [Step, unknown][] = [];
  const step = async <T>(name: Step, sent: unknown, answer: T) => {
    log.push([name, sent]);
    if (fail.includes(name)) throw new Error(name);
    return answer;
  };
  const calls: DraftCalls = {
    startSide: (sent) =>
      sent.role === "have"
        ? step("startHave", sent, { slug: "h" })
        : step("startWant", sent, { slug: "w" }),
    addToList: (sent) =>
      sent.slug === "h"
        ? step("addHave", sent, { entries: Array(added).fill(null) })
        : step("addWant", sent, { entries: [] }),
    deletePost: (sent) => step("deletePost", sent, undefined),
    readLists: () =>
      step(
        "readLists",
        undefined,
        read.map((slug) => ({ slug })),
      ),
  };
  return { calls, log, steps: () => log.map(([name]) => name) };
}

const MAKING: Step[] = ["startHave", "addHave", "startWant", "addWant", "readLists"];

const side = {
  name: "Draft",
  currency: null,
  hideSerial: false,
  openTo: "swaps",
  takesSwaps: false,
} as const;

describe("a draft from a grid", () => {
  test("makes both sides of a Swap post and reads the lists again", async () => {
    const { calls, log, steps } = fake();
    expect(await makeDraft(calls, input())).toEqual({ have: "h", want: "w", leftOut: 0 });
    expect(steps()).toEqual(MAKING);
    expect(log.slice(0, 4).map(([, sent]) => sent)).toEqual([
      { ...side, role: "have", profileAddress: "0xabc", removeOnReceive: false, with: undefined },
      { slug: "h", skipDups: true, from: { type: "objekts", tokenIds: ["1", "2", "3"] } },
      { ...side, role: "want", profileAddress: null, removeOnReceive: true, with: "h" },
      {
        slug: "w",
        skipDups: true,
        topUp: true,
        from: {
          type: "collections",
          slugs: [reprintable.slug, plain.slug, plain.slug],
        },
      },
    ]);
  });

  test("asks for an Original where the objekt can be a reprint, with RS left out", async () => {
    const { calls, log } = fake();
    await makeDraft(calls, input("original"));
    expect(log[3]![1]).toMatchObject({ from: { versions: ["original", null, null] } });
  });

  test.each([[[]], [["h"]]])("is deleted when only %p of its lists were read", async (read) => {
    const { calls, steps } = fake({ read });
    await expect(makeDraft(calls, input())).rejects.toThrow("the new lists were not read");
    expect(steps()).toEqual([...MAKING, "deletePost"]);
  });

  test.each(MAKING.slice(1))("is deleted when %s fails", async (failing) => {
    const { calls, log, steps } = fake({ fail: [failing] });
    await expect(makeDraft(calls, input())).rejects.toThrow(failing);
    expect(steps()).toEqual([...MAKING.slice(0, MAKING.indexOf(failing) + 1), "deletePost"]);
    expect(log.at(-1)![1]).toEqual({ slug: "h" });
  });

  test("deletes nothing when the first call fails", async () => {
    const { calls, steps } = fake({ fail: ["startHave"] });
    await expect(makeDraft(calls, input())).rejects.toThrow("startHave");
    expect(steps()).toEqual(["startHave"]);
  });

  test("passes on the first error when the delete fails too", async () => {
    const { calls } = fake({ fail: ["addWant", "deletePost"] });
    await expect(makeDraft(calls, input())).rejects.toThrow("addWant");
  });

  test("counts the copies left out", async () => {
    const { calls } = fake({ added: 2 });
    expect(await makeDraft(calls, input())).toMatchObject({ leftOut: 1 });
  });

  test("makes no Wants when no spare could be added", async () => {
    const { calls, steps } = fake({ added: 0 });
    const error = await makeDraft(calls, input()).catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf(NoSparesLeftError);
    expect((error as NoSparesLeftError).leftOut).toBe(3);
    expect(steps()).toEqual(["startHave", "addHave", "deletePost"]);
  });
});

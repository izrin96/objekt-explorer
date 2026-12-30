import { describe, expect, test } from "bun:test";

import { check } from "@/test/check";

import {
  appliedRatio,
  followedText,
  followedWords,
  groupRatio,
  highestOwn,
  postRatioText,
  ratioLabel,
  ratioName,
  ratioPair,
  ratioFieldSentence,
  ratioTargets,
  ratioText,
} from "./ratio-text";

const POST = { give: 3, get: 1 };

describe("appliedRatio", () => {
  test("the entry's own wins over the list's", () => {
    expect(appliedRatio(3, 2)).toEqual({ ratio: 3, inherited: false });
  });

  test("an entry without one follows the list", () => {
    expect(appliedRatio(null, 2)).toEqual({ ratio: 2, inherited: true });
    expect(appliedRatio(undefined, 2)).toEqual({ ratio: 2, inherited: true });
  });

  test("one that follows its post shows none", () => {
    expect(appliedRatio(null, POST)).toBeNull();
    expect(appliedRatio(10, POST)).toEqual({ ratio: 10, inherited: false });
  });

  test("an own 1 shows beside a ratio it replaces, and alone is none", () => {
    expect(appliedRatio(1, POST)).toEqual({ ratio: 1, inherited: false });
    expect(appliedRatio(1, 2)).toEqual({ ratio: 1, inherited: false });
    expect(appliedRatio(1, null)).toBeNull();
    expect(appliedRatio(undefined, null)).toBeNull();
  });
});

describe("groupRatio", () => {
  test("a grouped card shows the highest ratio among its copies", () => {
    expect(groupRatio([{ ratio: 2 }, { ratio: 4 }, { ratio: null }], 3)).toEqual({
      ratio: 4,
      inherited: false,
    });
    expect(groupRatio([{ ratio: null }, { ratio: 2 }], 3)).toEqual({ ratio: 3, inherited: true });
  });

  test("an own ratio wins a tie with the list's", () => {
    expect(groupRatio([{ ratio: null }, { ratio: 3 }], 3)).toEqual({ ratio: 3, inherited: false });
  });

  test("no ratio anywhere is none", () => {
    expect(groupRatio([{ ratio: null }, {}], null)).toBeNull();
  });
});

describe("highestOwn", () => {
  test("the highest own ratio among the copies", () => {
    expect(highestOwn([{ ratio: 2 }, { ratio: null }, { ratio: 4 }, {}], null)).toBe(4);
    expect(highestOwn([{ ratio: 1 }, {}], POST)).toBe(1);
  });

  test("none of their own is none, whatever they follow", () => {
    expect(highestOwn([{ ratio: null }, {}], 3)).toBeNull();
    expect(highestOwn([{ ratio: 1 }], null)).toBeNull();
    expect(highestOwn([], POST)).toBeNull();
  });
});

describe("ratioTargets", () => {
  const copies = [
    { id: "a1", collectionId: "A" },
    { id: "a2", collectionId: "A" },
    { id: "b1", collectionId: "B" },
    { id: "c1", collectionId: "C" },
  ];

  test("separate cards set only the selected copies", () => {
    expect(ratioTargets([copies[0]!], copies, false)).toEqual([copies[0]!]);
  });

  test("a combined card stands for every copy of its collection", () => {
    expect(ratioTargets([copies[0]!, copies[3]!], copies, true)).toEqual([
      copies[0]!,
      copies[1]!,
      copies[3]!,
    ]);
  });

  test("nothing selected sets nothing", () => {
    expect(ratioTargets([], copies, true)).toEqual([]);
  });
});

describe("ratioText", () => {
  test("a have entry asks N for one, a want entry gives N for one", () => {
    expect(ratioText(2, "have")).toBe("1:2");
    expect(ratioText(3, "want")).toBe("3:1");
  });
});

describe("ratioName", () => {
  test("the owner reads theirs and the other's", () => {
    check(ratioName(2, "have", { owner: true })).toBe("This one for 2 of theirs");
    check(ratioName(2, "want", { owner: true })).toBe("2 of mine for this one");
    check(ratioName(2, "want", { owner: true, rule: true })).toBe("2 of mine for one of these");
  });

  test("a reader reads the objekt's name, and a rule as one of these", () => {
    const name = "Lynn 312Z";
    check(ratioName(10, "have", { owner: false, name })).toBe("Lynn 312Z for 10 of yours");
    check(ratioName(3, "want", { owner: false, name })).toBe("3 of mine for your Lynn 312Z");
    check(ratioName(2, "want", { owner: false, rule: true })).toBe("2 of mine for one of these");
    check(ratioName(2, "have", { owner: false })).toBe("This one for 2 of yours");
    check(ratioName(3, "want", { owner: false, name, offer: true })).toBe(
      "3 of theirs for your Lynn 312Z",
    );
  });

  test("the owner is told a ratio comes from the list; a reader is not", () => {
    check(ratioName(2, "have", { owner: true, inherited: true })).toBe(
      "This one for 2 of theirs, from Ratio for all",
    );
    check(ratioName(2, "have", { owner: false, inherited: true, name: "Lynn 312Z" })).toBe(
      "Lynn 312Z for 2 of yours",
    );
  });
});

describe("postRatioText", () => {
  test("what the owner gives comes first, and nothing is reduced", () => {
    expect(postRatioText({ give: 3, get: 1 })).toBe("3:1");
    expect(postRatioText({ give: 1, get: 3 })).toBe("1:3");
    expect(postRatioText({ give: 6, get: 2 })).toBe("6:2");
  });

  test("reads the same way as an objekt's or a rule's chip", () => {
    expect(postRatioText(ratioPair(2, "have"))).toBe(ratioText(2, "have"));
    expect(postRatioText(ratioPair(2, "want"))).toBe(ratioText(2, "want"));
  });
});

describe("ratioFieldSentence", () => {
  const said = (side: "have" | "want", subject: "all" | "one" | "each" | "rule") =>
    ratioFieldSentence(side, subject)({ n: 2 });

  test("a have list gets the number, a want list gives it", () => {
    check(said("have", "all")).toBe("For any 1 of mine, I get 2");
    check(said("want", "all")).toBe("For any 1 of theirs, I give 2");
    check(said("have", "one")).toBe("For this one, I get 2");
    check(said("want", "one")).toBe("For this one, I give 2");
    check(said("have", "each")).toBe("For each of these, I get 2");
    check(said("want", "each")).toBe("For each of these, I give 2");
    check(said("want", "rule")).toBe("For one of these, I give 2");
  });
});

describe("followedText", () => {
  test("a post's pair, or a list's number on its side", () => {
    expect(followedText(POST, "want")).toBe("3:1");
    expect(followedText(2, "have")).toBe("1:2");
    expect(followedText(2, "want")).toBe("2:1");
  });
});

describe("followedWords", () => {
  test("a post's pair, or a list's number on its side", () => {
    check(followedWords(POST, "want")).toBe("Any 3 of mine for 1 of theirs");
    check(followedWords(2, "have")).toBe("Any 1 of mine for 2 of theirs");
  });
});

describe("ratioLabel", () => {
  test("starts with the chip's text, then its words mid-sentence", () => {
    check(ratioLabel(2, "have", { owner: true })).toBe("1:2, this one for 2 of theirs");
    check(ratioLabel(3, "want", { owner: false, name: "Lynn 312Z" })).toBe(
      "3:1, 3 of mine for your Lynn 312Z",
    );
  });

  test("a name keeps its capital", () => {
    check(ratioLabel(2, "have", { owner: false, name: "Lynn 312Z" })).toBe(
      "1:2, Lynn 312Z for 2 of yours",
    );
  });
});

import { describe, expect, test } from "bun:test";

import { liveText } from "./live-text";

const ASKS = "They ask for 2 of yours. Add 2 more, or pay a top-up.";
const EXPIRES = "Expires in 7 days.";

describe("liveText", () => {
  const start = { get: 0, give: 0, needs: "Add at least one objekt." };

  test("a pick tells the counts and what Send now needs", () => {
    expect(liveText(start, { get: 1, give: 0, needs: ASKS })).toBe(
      `You get 1, you give 0. ${ASKS}`,
    );
  });

  test("several changes are told as where they ended", () => {
    expect(liveText({ get: 1, give: 0, needs: ASKS }, { get: 1, give: 2, needs: EXPIRES })).toBe(
      `You get 1, you give 2. ${EXPIRES}`,
    );
  });

  test("what Send needs is left out while it stays the same", () => {
    const before = { get: 1, give: 2, needs: EXPIRES };
    expect(liveText(before, { ...before, give: 3 })).toBe("You get 1, you give 3.");
  });

  test("money or a note tells only what Send now needs", () => {
    const before = { get: 1, give: 0, needs: ASKS };
    expect(liveText(before, { ...before, needs: EXPIRES })).toBe(EXPIRES);
    expect(liveText(before, { ...before })).toBeNull();
  });
});

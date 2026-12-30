import { describe, expect, test } from "bun:test";

import { type Budget, firstOver, networkOf, readBudgets, type Surface } from "./read-budget";

const headers = (address: string, agent?: string, more: Record<string, string> = {}) =>
  new Headers({ "cf-connecting-ip": address, ...(agent && { "user-agent": agent }), ...more });

const signedOut = (address: string, agent?: string, more?: Record<string, string>) =>
  readBudgets({ read: "holders", surface: "rpc", headers: headers(address, agent, more) });

function counter() {
  const counts = new Map<string, number>();
  const isOver = async ({ key, max }: Budget) => {
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts.get(key)! > max;
  };
  const answered = async (calls: Budget[][]) => {
    let n = 0;
    for (const budgets of calls) if (!(await firstOver(budgets, isOver))) n += 1;
    return n;
  };
  return { counts, answered };
}

describe("networkOf", () => {
  test.each([
    ["203.0.113.7", "203.0.113.0/24"],
    ["203.0.113.250", "203.0.113.0/24"],
    ["203.0.114.7", "203.0.114.0/24"],
    ["2001:db8:1::5", "2001:db8:1::/48"],
    ["2001:DB8:0001:ffff:0000:0000:0000:0005", "2001:db8:1::/48"],
    ["2001:db8:2::5", "2001:db8:2::/48"],
    ["2001:db8::1", "2001:db8:0::/48"],
    ["::1", "0:0:0::/48"],
    ["::ffff:203.0.113.7", "203.0.113.0/24"],
    ["::ffff:cb00:7107", "203.0.113.0/24"],
    ["fe80::1%eth0", "fe80::1%eth0"],
    ["1:2:3:4::1.2.3.4", "1:2:3:4::1.2.3.4"],
    ["::", "0:0:0::/48"],
    ["not an address", "not an address"],
    [undefined, "unknown"],
  ])("%p is in %p", (address, network) => {
    expect(networkOf(address)).toBe(network);
  });
});

describe("readBudgets", () => {
  const of = (read: "activity" | "holders", surface: Surface | undefined, userId?: string) =>
    readBudgets({ read, surface, userId, headers: headers("203.0.113.7", "tool/1") });

  test("a signed-out call counts for its client, then for its network", () => {
    for (const budgets of [of("activity", "v1"), of("holders", "rpc")])
      expect(budgets.map(({ max }) => max)).toEqual([60, 300]);
  });

  test("the public and the internal holders address share their budgets", () => {
    expect(of("holders", "v1")).toEqual(of("holders", "rpc"));
    expect(of("holders", "v1", "u1")).toEqual(of("holders", "rpc", "u1"));
  });

  test("a signed-in viewer counts for their account alone", () => {
    const [own, ...rest] = of("holders", "rpc", "u1");
    expect(own).toEqual({ key: "read:holders:rl:user:u1", max: 60 });
    expect(rest).toEqual([]);
  });

  test("the site's own feed and a call with no surface have no limit", () => {
    expect(of("activity", "rpc")).toEqual([]);
    expect(of("activity", undefined)).toEqual([]);
    expect(of("holders", undefined)).toEqual([]);
  });

  test("activity and holders share no key", () => {
    const keys = [...of("activity", "v1"), ...of("holders", "v1")].map(({ key }) => key);
    expect(new Set(keys).size).toBe(4);
  });

  test("a user agent changes the client and not the network, a referer neither", () => {
    const [client, network] = signedOut("203.0.113.7", "tool/1");
    const [other, same] = signedOut("203.0.113.9", "tool/2");
    expect(other!.key).not.toBe(client!.key);
    expect(same).toEqual(network!);
    expect(signedOut("203.0.113.7", "tool/1", { referer: "https://objekt.top/" })).toEqual([
      client!,
      network!,
    ]);
    expect(client!.key).not.toContain("tool/1");
    expect(signedOut("203.0.113.7")).toHaveLength(2);
  });
});

describe("firstOver", () => {
  const times = (n: number, budgets: (i: number) => Budget[]) =>
    Array.from({ length: n }, (_, i) => budgets(i));

  test("changing address inside a /48 does not help", async () => {
    const calls = times(61, (i) => signedOut(`2001:db8:1::${(i % 16).toString(16)}`, "tool/1"));
    expect(await counter().answered(calls)).toBe(60);
  });

  test("one loud tool leaves the others their calls", async () => {
    const { answered, counts } = counter();
    expect(await answered(times(500, () => signedOut("203.0.113.7", "loud/1")))).toBe(60);
    expect(await answered(times(20, () => signedOut("203.0.113.8", "quiet/1")))).toBe(20);
    expect(counts.get(signedOut("203.0.113.7")[1]!.key)).toBe(80);
  });

  test("changing the user agent ends at the network's total", async () => {
    const calls = times(400, (i) => signedOut("203.0.113.7", `tool/${i}`));
    expect(await counter().answered(calls)).toBe(300);
  });

  test("a store that never says over refuses nobody", async () => {
    expect(await firstOver(signedOut("203.0.113.7"), async () => false)).toBeNull();
  });
});

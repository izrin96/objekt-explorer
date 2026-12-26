import { describe, expect, test } from "bun:test";

import { QueryClient, QueryObserver } from "@tanstack/react-query";

import { dropUnshownCopies, moveListCopy } from "./list-copies";

const plain = ["list", { slug: "abc" }];
const underProfile = ["list", { slug: "spares", address: "0xabc" }];

describe("moveListCopy", () => {
  test("replaces an older copy that would redirect back", () => {
    const client = new QueryClient();
    client.setQueryData(plain, { profileSlug: "spares" });
    moveListCopy(client, { from: underProfile, to: plain, list: { profileSlug: null } });
    expect(client.getQueryData(plain)).toEqual({ profileSlug: null });
  });

  test("leaves no copy behind to replace a newer one after a relink", () => {
    const client = new QueryClient();
    client.setQueryData(underProfile, { profileSlug: null });
    moveListCopy(client, { from: underProfile, to: plain, list: { profileSlug: null } });
    expect(client.getQueryData(underProfile)).toBeUndefined();
  });
});

describe("dropUnshownCopies", () => {
  test("drops the copies the list routes would read however old", () => {
    const client = new QueryClient();
    client.setQueryData(plain, { profileSlug: "spares" });
    client.setQueryData(["profile"], "kept");
    dropUnshownCopies(client, ["list"]);
    expect(client.getQueryData(plain)).toBeUndefined();
    expect(client.getQueryData(["profile"])).toBe("kept");
  });

  test("keeps the copy a page is showing", () => {
    const client = new QueryClient();
    client.setQueryData(plain, { profileSlug: "spares" });
    const stop = new QueryObserver(client, { queryKey: plain, staleTime: Infinity }).subscribe(
      () => {},
    );
    dropUnshownCopies(client, ["list"]);
    expect(client.getQueryData(plain)).toEqual({ profileSlug: "spares" });
    stop();
  });

  test("lets a read still on its way finish", async () => {
    const client = new QueryClient();
    const loading = Promise.withResolvers<string>();
    const read = client.fetchQuery({ queryKey: plain, queryFn: () => loading.promise });
    dropUnshownCopies(client, ["list"]);
    loading.resolve("list");
    await expect(read).resolves.toBe("list");
  });
});

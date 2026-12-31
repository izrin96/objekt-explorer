import { describe, expect, test } from "bun:test";

import { planThumbnailFiles } from "./thumbnail-files";

const host = "https://media.example/";
const keyFromUrl = (url: string) => (url.startsWith(host) ? url.slice(host.length) : null);
const key = "collection-images/thumbnail/a-1.webp";
const all = [160, 320, 420].map((width) => `collection-images/thumbnail/a-1-${width}w.webp`);

const plan = (urls: (string | null)[], stored: string[]) =>
  planThumbnailFiles({ urls, stored: new Set(stored), keyFromUrl });

describe("planThumbnailFiles", () => {
  test("nothing missing", () => {
    expect(plan([host + key], [key, ...all])).toEqual({
      thumbnails: 1,
      missing: [],
      outsideStorage: [],
    });
  });

  test("one width missing", () => {
    const stored = [key, ...all.filter((file) => !file.endsWith("-320w.webp"))];
    expect(plan([host + key], stored).missing).toEqual([{ url: host + key, key, widths: [320] }]);
  });

  test("a Cosmo URL and an empty row have none to miss", () => {
    const cosmo = "https://imagedelivery.net/a/b/thumbnail";
    expect(plan([cosmo, null], [])).toEqual({ thumbnails: 0, missing: [], outsideStorage: [] });
  });

  test("a stored thumbnail on another host is reported, not passed over", () => {
    const url = `https://old.example/${key}`;
    expect(plan([url], [key, ...all])).toEqual({
      thumbnails: 0,
      missing: [],
      outsideStorage: [url],
    });
  });
});

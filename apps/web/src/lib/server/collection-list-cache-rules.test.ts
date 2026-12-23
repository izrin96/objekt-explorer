import { describe, expect, test } from "bun:test";

import {
  chooseAnswer,
  isCollectionListPath,
  isNotModified,
  jsonEncoding,
  listCacheControl,
  listCacheKey,
  sharedVary,
  unfilteredListUrl,
  withoutCookieVary,
} from "./collection-list-cache-rules";

const key = (path: string) => listCacheKey(new URL(path, "https://objekt.top"));

describe("listCacheKey", () => {
  test("keys the unfiltered list by its parsed shape", () => {
    expect(key("/api/v1/collections?originals=false&ids=false")).toBe("originals=false&ids=false");
    expect(key("/api/v1/collections?ids=false&originals=false")).toBe("originals=false&ids=false");
    expect(key("/api/v1/collections")).toBe("originals=true&ids=true");
  });

  test("gives every spelling of a value the same key", () => {
    const keys = ["false", "FALSE", "0", "no", "oFf", "n"].map((value) =>
      key(`/api/v1/collections?originals=false&ids=${value}`),
    );
    expect(new Set(keys)).toEqual(new Set(["originals=false&ids=false"]));
  });

  test("leaves filtered and refused requests to the handler", () => {
    expect(key("/api/v1/collections?artist=artms&originals=false")).toBeNull();
    expect(key("/api/v1/collections?at=2026-01-01T00:00:00.000Z")).toBeNull();
    expect(key("/api/v1/collections?ids=maybe")).toBeNull();
    expect(key("/api/v1/collections?ids=false&ids=true")).toBeNull();
  });
});

describe("listCacheKey with artists", () => {
  const base = "/api/v1/collections";
  const unfiltered = "originals=true&ids=true";

  test("names of every artist, in any order and case, share the unfiltered key", () => {
    expect(key(`${base}?artist=tripleS&artist=artms&artist=idntt`)).toBe(unfiltered);
    expect(key(`${base}?artist=idntt&artist=TRIPLES&artist=Artms`)).toBe(unfiltered);
    expect(key(`${base}?artist=triples&artist=artms&artist=idntt&originals=false&ids=false`)).toBe(
      "originals=false&ids=false",
    );
  });

  test("duplicates of a valid artist do not matter while all three are present", () => {
    expect(key(`${base}?artist=artms&artist=artms&artist=tripleS&artist=idntt`)).toBe(unfiltered);
  });

  test("a subset, an unknown artist or an empty one is left to the handler", () => {
    expect(key(`${base}?artist=artms&artist=idntt`)).toBeNull();
    expect(key(`${base}?artist=artms&artist=artms`)).toBeNull();
    expect(key(`${base}?artist=artms`)).toBeNull();
    expect(key(`${base}?artist=tripleS&artist=artms&artist=idntt&artist=other`)).toBeNull();
    expect(key(`${base}?artist=tripleS&artist=artms&artist=`)).toBeNull();
    expect(key(`${base}?artist=`)).toBeNull();
  });

  test("a comma list is one unknown artist, as the input schema reads it", () => {
    expect(key(`${base}?artist=tripleS,artms,idntt`)).toBeNull();
    expect(key(`${base}?artist=tripleS,artms&artist=idntt`)).toBeNull();
  });

  test("bracket spellings are left to the handler", () => {
    expect(key(`${base}?artist[]=tripleS&artist[]=artms&artist[]=idntt`)).toBeNull();
    expect(key(`${base}?artist[0]=tripleS&artist[1]=artms&artist[2]=idntt`)).toBeNull();
  });

  test("more than the schema's ten artists is left to the handler", () => {
    const eleven = ["tripleS", "artms", "idntt", ...Array<string>(8).fill("artms")];
    expect(key(`${base}?${eleven.map((a) => `artist=${a}`).join("&")}`)).toBeNull();
  });

  test("any other param keeps the handler", () => {
    const all = "artist=tripleS&artist=artms&artist=idntt";
    expect(key(`${base}?${all}&at=2026-01-01T00:00:00.000Z`)).toBeNull();
    expect(key(`${base}?${all}&other=1`)).toBeNull();
    expect(key(`${base}?${all}&ids=false&ids=true`)).toBeNull();
    expect(key(`${base}?${all}&originals=false&originals=false`)).toBeNull();
    expect(key(`${base}?${all}&ids=maybe`)).toBeNull();
  });
});

describe("unfilteredListUrl", () => {
  test("drops every artist param and keeps the rest", () => {
    const url = new URL(
      "https://objekt.top/api/v1/collections?artist=artms&originals=false&artist=idntt&ids=false",
    );
    expect(unfilteredListUrl(url).href).toBe(
      "https://objekt.top/api/v1/collections?originals=false&ids=false",
    );
  });

  test("leaves a URL with no artist as it is", () => {
    const href = "https://objekt.top/api/v1/collections?ids=%66alse";
    expect(unfilteredListUrl(new URL(href)).href).toBe(href);
  });
});

describe("isNotModified", () => {
  const modified = Date.UTC(2026, 10, 8, 11, 12, 59);
  const now = Date.UTC(2026, 10, 8, 11, 13, 0);

  test("answers 304 for a date at or after the last change, to the second", () => {
    expect(isNotModified("Sun, 08 Nov 2026 11:12:59 GMT", modified, now)).toBe(true);
    expect(isNotModified("Sun, 08 Nov 2026 11:13:00 GMT", modified, now)).toBe(true);
    expect(isNotModified("Sun, 08 Nov 2026 11:12:58 GMT", modified, now)).toBe(false);
  });

  test("sends the full list for a date in the future", () => {
    expect(isNotModified("Fri, 01 Jan 2100 00:00:00 GMT", modified, now)).toBe(false);
  });

  test("sends the list when the header is absent, empty, invalid or before 1970", () => {
    expect(isNotModified(null, modified, now)).toBe(false);
    expect(isNotModified("", modified, now)).toBe(false);
    expect(isNotModified("not a date", modified, now)).toBe(false);
    expect(isNotModified("Wed, 31 Dec 1969 23:59:59 GMT", modified, now)).toBe(false);
    expect(isNotModified("Thu, 01 Jan 1970 00:00:00 GMT", modified, now)).toBe(false);
  });
});

describe("chooseAnswer", () => {
  const modified = Date.UTC(2026, 10, 8, 11, 12, 59);
  const current = "Sun, 08 Nov 2026 11:13:00 GMT";
  const stale = "Sun, 08 Nov 2026 11:12:00 GMT";
  const now = Date.UTC(2026, 10, 8, 11, 13, 0);
  const fresh = { lastModifiedMs: modified, ageMs: 5_000 };
  const old = { lastModifiedMs: modified, ageMs: 600_000 };

  test("a fresh copy answers a current date with 304", () => {
    expect(chooseAnswer(current, fresh, true, 60_000, now)).toBe("not-modified");
  });

  test("an old copy of an unchanged list still answers a current date with 304", () => {
    expect(chooseAnswer(current, old, true, 60_000, now)).toBe("not-modified");
  });

  test("an old copy is rebuilt for a stale date, a fresh one is served", () => {
    expect(chooseAnswer(stale, old, true, 60_000, now)).toBe("rebuild");
    expect(chooseAnswer(stale, fresh, true, 60_000, now)).toBe("serve");
  });

  test("a changed list is rebuilt whatever the date", () => {
    expect(chooseAnswer(current, fresh, false, 60_000, now)).toBe("rebuild");
    expect(chooseAnswer(null, fresh, false, 60_000, now)).toBe("rebuild");
  });

  test("a date in the future is no header", () => {
    expect(chooseAnswer("Fri, 01 Jan 2100 00:00:00 GMT", fresh, true, 60_000, now)).toBe("serve");
    expect(chooseAnswer("Fri, 01 Jan 2100 00:00:00 GMT", old, true, 60_000, now)).toBe("rebuild");
  });

  test("with no header a fresh copy is served and an old one rebuilt", () => {
    expect(chooseAnswer(null, fresh, true, 60_000, now)).toBe("serve");
    expect(chooseAnswer(null, old, true, 60_000, now)).toBe("rebuild");
  });
});

describe("jsonEncoding", () => {
  test("prefers brotli, then gzip", () => {
    expect(jsonEncoding("gzip, deflate, br, zstd", true)).toBe("br");
    expect(jsonEncoding("gzip, deflate", true)).toBe("gzip");
    expect(jsonEncoding("identity", true)).toBe("identity");
    expect(jsonEncoding(null, true)).toBe("identity");
  });

  test("sends it as is when compression is off", () => {
    expect(jsonEncoding("br", false)).toBe("identity");
  });
});

describe("listCacheControl", () => {
  test("lets a shared cache store 200 and 304, after confirming each use", () => {
    expect(listCacheControl(200)).toBe("public, max-age=0, must-revalidate");
    expect(listCacheControl(304)).toBe("public, max-age=0, must-revalidate");
  });

  test("keeps every other status out of every cache", () => {
    for (const status of [400, 404, 500, 503]) expect(listCacheControl(status)).toBe("no-store");
  });
});

describe("withoutCookieVary", () => {
  test("drops Cookie in any letter case and keeps the rest in order", () => {
    expect(withoutCookieVary("Cookie")).toBeNull();
    expect(withoutCookieVary("Cookie, Accept-Encoding")).toBe("Accept-Encoding");
    expect(withoutCookieVary("accept-encoding, cookie")).toBe("accept-encoding");
    expect(withoutCookieVary("Accept-Encoding")).toBe("Accept-Encoding");
    expect(withoutCookieVary("COOKIE,Origin , Accept-Encoding")).toBe("Origin, Accept-Encoding");
    expect(withoutCookieVary(null)).toBeNull();
  });
});

describe("sharedVary", () => {
  test("names Accept-Encoding once on 200 and 304, whatever the middleware added", () => {
    expect(sharedVary(200, "Cookie")).toBe("Accept-Encoding");
    expect(sharedVary(304, null)).toBe("Accept-Encoding");
    expect(sharedVary(200, "Cookie, Accept-Encoding")).toBe("Accept-Encoding");
    expect(sharedVary(200, "accept-encoding, Cookie")).toBe("accept-encoding");
  });

  test("leaves an error without Cookie, and without a field it did not name", () => {
    expect(sharedVary(400, "Cookie")).toBeNull();
    expect(sharedVary(500, "Cookie, Accept-Encoding")).toBe("Accept-Encoding");
  });
});

describe("isCollectionListPath", () => {
  test("matches the path, with or without one trailing slash", () => {
    expect(isCollectionListPath("/api/v1/collections")).toBe(true);
    expect(isCollectionListPath("/api/v1/collections/")).toBe(true);
  });

  test("matches nothing else", () => {
    for (const path of [
      "/api/v1/collections//",
      "//api/v1/collections",
      "/api/v1/collections/rarity",
      "/api/v1/collections/abc/holders",
      "/api/v1/Collections",
      "/API/v1/collections",
      "/api/v1/%63ollections",
      "/api/v1/collections%2F",
      "/ko/api/v1/collections",
      "/api/v1/collections/ ",
      "/api/v1",
      "",
    ]) {
      expect(isCollectionListPath(path)).toBe(false);
    }
  });
});

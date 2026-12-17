import { describe, expect, it } from "bun:test";

import { cosmoExplorerCollectionUrl, cosmoExplorerProfileUrl } from "./cosmo-explorer";

describe("cosmoExplorerProfileUrl", () => {
  it("prefers the nickname", () => {
    expect(cosmoExplorerProfileUrl("izrin96", "0xabc")).toBe("https://cosmoexplorer.net/@izrin96");
  });

  it("falls back to the address", () => {
    expect(cosmoExplorerProfileUrl(null, "0xabc")).toBe("https://cosmoexplorer.net/@0xabc");
  });

  it("encodes a nickname with reserved characters", () => {
    expect(cosmoExplorerProfileUrl("a/b c", "0xabc")).toBe("https://cosmoexplorer.net/@a%2Fb%20c");
  });
});

describe("cosmoExplorerCollectionUrl", () => {
  it("links the collection by slug", () => {
    expect(cosmoExplorerCollectionUrl("divine02-seoyeon-311z")).toBe(
      "https://cosmoexplorer.net/collections/divine02-seoyeon-311z",
    );
  });
});

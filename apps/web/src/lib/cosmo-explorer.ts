const BASE = "https://cosmoexplorer.net";

/** Profile page; the site resolves a nickname or a wallet address under `/@`. */
export function cosmoExplorerProfileUrl(nickname: string | null, address: string) {
  return `${BASE}/@${encodeURIComponent(nickname ?? address)}`;
}

/** Collection page by our slug; the site has no per-serial page. */
export function cosmoExplorerCollectionUrl(slug: string) {
  return `${BASE}/collections/${encodeURIComponent(slug)}`;
}

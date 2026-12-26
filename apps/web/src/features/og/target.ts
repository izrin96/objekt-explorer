const OG_PAGES = ["home", "activity", "market", "trade", "live"] as const;

export type OgTarget =
  | { kind: "page"; page: (typeof OG_PAGES)[number] }
  | { kind: "profile"; nickname: string }
  | { kind: "list"; slug: string }
  | { kind: "profile-list"; nickname: string; slug: string }
  | { kind: "person"; handle: string }
  | { kind: "post"; handle: string; slug: string }
  | { kind: "objekt"; slug: string };

const PREFIX = "/og/";
const SUFFIX = ".png";
const MAX_PATH = 1024;
// Postgres refuses a NUL in a text parameter
const CONTROL_CHAR = /\p{Cc}/u;

export const isOgPath = (pathname: string) => pathname.startsWith(PREFIX);

function namesOf(target: OgTarget): string[] {
  switch (target.kind) {
    case "page":
      return [target.page];
    case "profile":
      return [target.nickname];
    case "person":
      return [target.handle];
    case "list":
    case "objekt":
      return [target.slug];
    case "profile-list":
      return [target.nickname, target.slug];
    case "post":
      return [target.handle, target.slug];
  }
}

export function ogPath(target: OgTarget): string {
  return `${PREFIX}${[target.kind, ...namesOf(target)].map(encodeURIComponent).join("/")}${SUFFIX}`;
}

export function ogCacheKey(target: OgTarget): string {
  if ("nickname" in target) return ogPath({ ...target, nickname: target.nickname.toLowerCase() });
  if ("handle" in target) return ogPath({ ...target, handle: target.handle.toLowerCase() });
  return ogPath(target);
}

function decodeName(encoded: string): string | null {
  try {
    const name = decodeURIComponent(encoded);
    return name === "" || CONTROL_CHAR.test(name) ? null : name;
  } catch {
    return null;
  }
}

/** The target an undecoded URL path names, or null when it names none. */
export function parseOgPath(pathname: string): OgTarget | null {
  if (pathname.length > MAX_PATH) return null;
  if (!pathname.startsWith(PREFIX) || !pathname.endsWith(SUFFIX)) return null;
  const [kind, ...encoded] = pathname.slice(PREFIX.length, -SUFFIX.length).split("/");
  const names = encoded.map(decodeName);
  const [first, second] = names;
  if (!first || names.length > 2) return null;

  if (names.length === 2) {
    if (!second) return null;
    if (kind === "profile-list") return { kind, nickname: first, slug: second };
    if (kind === "post") return { kind, handle: first, slug: second };
    return null;
  }
  if (kind === "page") {
    const page = OG_PAGES.find((name) => name === first);
    return page ? { kind, page } : null;
  }
  if (kind === "profile") return { kind, nickname: first };
  if (kind === "person") return { kind, handle: first };
  if (kind === "list" || kind === "objekt") return { kind, slug: first };
  return null;
}

const OG_SIZE = { width: 1200, height: 630 } as const;

export const ogImage = (target: OgTarget) => ({ url: ogPath(target), ...OG_SIZE });

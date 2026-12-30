export type Secret = { name: string; value: string };

// The root .env keeps earlier production addresses as comments, and those still work.
const ASSIGNMENT =
  /^[ \t]*(?:#[ \t]*)?(?:export[ \t]+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(?:"([^"]*)"|'([^']*)'|([^\s#"'].*?)(?=[ \t]+#|[ \t]*$))/gm;
const SECRET_NAME = /KEY|SECRET|PASS|TOKEN|SALT|DATABASE_URL|REDIS|RELAY_FROM/;
const PLAIN = /^(true|false|[\d.,:_-]+)$/i;
const KEY_IN_URL = /^(?=.*\d)(?=.*[a-z])[\w-]{20,}$/i;
const MIN_LENGTH = 8;

export const isLocalHost = (host: string | undefined): boolean =>
  /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(host ?? "");

function decoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function partsOf(name: string, value: string): string[] {
  const url = value.includes("://") ? URL.parse(value) : null;
  if (!url) return SECRET_NAME.test(name) ? [value] : [];
  const keys = [
    ...url.pathname.split("/").filter((part) => KEY_IN_URL.test(part)),
    ...[...url.searchParams]
      .filter(([param]) => SECRET_NAME.test(param.toUpperCase()))
      .map(([, key]) => key),
  ];
  const parts = [url.password, decoded(url.password), ...keys].filter(Boolean);
  if (isLocalHost(url.hostname)) return parts;
  if (!SECRET_NAME.test(name) && parts.length === 0) return [];
  // The same address with another database or other options is as secret as the one in the file.
  const login = value.slice(0, value.indexOf(url.host) + url.host.length);
  return [value, login, ...parts];
}

export function secretsIn(env: string): Secret[] {
  return [...env.matchAll(ASSIGNMENT)].flatMap(([, name, double, single, bare]) =>
    partsOf(name, double ?? single ?? bare).map((value) => ({ name, value })),
  );
}

/** `known` is what the repo itself publishes (.env.example): hiding it would only garble output. */
export function redactor(secrets: Secret[], known: Secret[]): (text: string) => string {
  const isPublic = new Set(known.map(({ value }) => value));
  const names = new Map<string, string>();
  for (const { name, value } of secrets) {
    if (value.length < MIN_LENGTH || PLAIN.test(value) || isPublic.has(value)) continue;
    for (const form of [value, encodeURIComponent(value)]) {
      if (!names.has(form)) names.set(form, name);
    }
  }
  if (names.size === 0) return (text) => text;
  const longestFirst = [...names.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(longestFirst.map((form) => RegExp.escape(form)).join("|"), "g");
  return (text) => text.replace(pattern, (form) => `[redacted ${names.get(form)}]`);
}

export function mapStrings(value: unknown, change: (text: string) => string): unknown {
  if (typeof value === "string") return change(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, change));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, mapStrings(item, change)]),
  );
}

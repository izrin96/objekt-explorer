import { commandsIn } from "./shell";

type Secret = { name: string; value: string };

// The root .env keeps earlier production addresses as comments, and those still work.
const ASSIGNMENT =
  /^[ \t]*(?:#[ \t]*)?(?:export[ \t]+)?([A-Z][A-Z0-9_]*)[ \t]*=[ \t]*(?:"([^"]*)"|'([^']*)'|([^\s#"'].*?)(?=[ \t]+#|[ \t]*$))/gm;
const SECRET_NAME =
  /KEY|SECRET|PASS|TOKEN|SALT|EMAIL|DATABASE_URL|REDIS|RELAY_FROM|(^|_)PROXY(_|$)/;
/** Switches, numbers and single words stand in ordinary output too. */
const PLAIN = /^([a-z]{1,12}|TRUE|FALSE|[\d.,:_-]+)$/;
const KEY_IN_URL = /^(?=.*\d)(?=.*[a-z])[\w-]{20,}$/i;
const LOGIN_WITHOUT_SCHEME = /^[^\s/@:]+:[^\s@]+@[^\s/]+/;
const MIN_LENGTH = 8;
const MIN_LINE = 20;

export const isLocalHost = (host: string | undefined): boolean =>
  /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(host ?? "");

function decoded(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function addressIn(value: string): URL | null {
  if (value.includes("://")) return URL.parse(value);
  return LOGIN_WITHOUT_SCHEME.test(value) ? URL.parse(`http://${value}`) : null;
}

function partsOf(name: string, value: string): string[] {
  const isSecret = SECRET_NAME.test(name);
  const url = addressIn(value);
  if (!url) {
    const long = value.split(/\n|\\n/).filter((line) => line.length >= MIN_LINE);
    return isSecret ? [value, ...long.filter((line) => !line.startsWith("-----"))] : [];
  }
  const keys = [
    ...url.pathname.split("/").filter((part) => KEY_IN_URL.test(part)),
    ...[...url.searchParams]
      .filter(([param]) => SECRET_NAME.test(param.toUpperCase()))
      .map(([, key]) => key),
  ];
  if (isLocalHost(url.hostname)) return keys;
  const passwords = [url.password, decoded(url.password)].filter(Boolean);
  if (!isSecret && passwords.length + keys.length === 0) return [];
  // The same address with another database or other options is as secret as the one in the file.
  const login = /^([a-z][a-z+.-]*:\/\/)?[^/?#]*/i.exec(value)?.[0] ?? value;
  return [value, ...(isSecret || url.password ? [login] : []), ...passwords, ...keys];
}

const assignments = (env: string) =>
  [...env.matchAll(ASSIGNMENT)].map(([, name, double, single, bare]) => ({
    name,
    value: double ?? single ?? bare,
  }));

export const secretsIn = (env: string): Secret[] =>
  assignments(env).flatMap(({ name, value }) =>
    partsOf(name, value).map((part) => ({ name, value: part })),
  );

/** Hiding what .env.example publishes would only garble output. */
export function redactor(secrets: Secret[], example = ""): (text: string) => string {
  const published = new Set([...assignments(example), ...secretsIn(example)].map((s) => s.value));
  const names = new Map<string, string>();
  for (const { name, value } of secrets) {
    if (value.length < MIN_LENGTH || PLAIN.test(value) || published.has(value)) continue;
    for (const form of [value, encodeURIComponent(value), JSON.stringify(value).slice(1, -1)]) {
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

const ENV_FILE = /(^|[/<=@{,])\.env(\.local|\.?[*?{].*)?([,}].*)?$/;
const NAMES_WITHOUT_READING = /^--(env-file(-if-exists)?|exclude)$/;
const PRINTS_NO_CONTENT = new Set([
  ...["ls", "eza", "stat", "wc", "cmp", "test", "[", "[[", "touch", "chmod", "rm"],
  ...["source", ".", "export", "echo", "printf", "git"],
]);

export function readsEnvFile(command: string): boolean {
  return commandsIn(command, "/").some(({ words }) => {
    const [program, ...args] = words;
    if (/^(ba|z)?sh$/.test(program) && args.some(readsEnvFile)) return true;
    if (program === "cp" && args.at(-2)?.endsWith(".env.example")) return false;
    if (PRINTS_NO_CONTENT.has(program) && !args.includes("--no-index")) return false;
    return words.some(
      (word, at) =>
        ENV_FILE.test(word) &&
        ![words[at - 1] ?? "", word.split("=")[0]].some((flag) => NAMES_WITHOUT_READING.test(flag)),
    );
  });
}

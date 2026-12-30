import { resolve } from "node:path";

/** One simple command of a Bash call, and the folder it runs in. */
export type Command = { words: string[]; dir: string };

const PREFIXES = ["rtk", "bypass", "then", "do", "{", "!", "if"];
const SUBSTITUTION = /[$<]\((?:[^()]|\([^()]*\))*\)/g;
const SEGMENT = new RegExp(
  `(?:"(?:\\\\.|[^"\\\\])*"|'[^']*'|\\\\\\n|[<>]&|&>|${SUBSTITUTION.source}|[^"'\\n;&|()]|["'])+`,
  "g",
);

const withoutHeredocs = (command: string) =>
  command.replace(/<<-?\s*['"\\]?([\w-]+)['"]?([^\n]*)\n(?:[\s\S]*?\n)??\s*\1(?=\n|$)/g, "$2");

function wordsOf(segment: string): string[] {
  return (segment.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])+/g) ?? []).map((word) =>
    word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double, single) => double ?? single),
  );
}

export function commandsIn(command: string, cwd: string): Command[] {
  const commands: Command[] = [];
  const variables = new Map<string, string>();
  let dir = cwd;
  for (const [segment] of withoutHeredocs(command).matchAll(SEGMENT)) {
    const unquoted = segment.replace(/"(?:\\.|[^"\\])*"|'[^']*'/g, "''");
    for (const [inner] of unquoted.matchAll(SUBSTITUTION)) {
      commands.push(...commandsIn(inner.slice(2, -1), dir));
    }
    const words = wordsOf(segment.replace(SUBSTITUTION, "$()")).map((word) =>
      word.replace(/\$\{?(\w+)\}?/g, (use, name) => variables.get(name) ?? use),
    );
    while (/^\w+=/.test(words[0] ?? "") || PREFIXES.includes(words[0])) {
      const [, name, value] = /^(\w+)=(.*)$/.exec(words.shift() ?? "") ?? [];
      if (name) variables.set(name, value);
    }
    if (words[0] === "cd" && words[1]) dir = resolve(dir, words[1]);
    if (words.length > 0) commands.push({ words, dir });
  }
  return commands;
}

/** The parts of a git command, with `-C` applied; null for any other command. */
export function gitCall({
  words,
  dir,
}: Command): { dir: string; verb: string; args: string[] } | null {
  if (words[0] !== "git") return null;
  let at = 1;
  while (words[at]?.startsWith("-")) {
    if (words[at] === "-C" && words[at + 1]) dir = resolve(dir, words[at + 1]);
    at += words[at] === "-C" || words[at] === "-c" ? 2 : 1;
  }
  return { dir, verb: words[at] ?? "", args: words.slice(at + 1) };
}

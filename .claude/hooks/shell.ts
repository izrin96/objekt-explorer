import { resolve } from "node:path";

export type Command = { words: string[]; dir: string };

const PREFIXES = ["rtk", "bypass", "then", "do", "{", "!", "if"];

const withoutHeredocs = (command: string) =>
  command.replace(/<<-?\s*['"\\]?([\w-]+)['"]?([^\n]*)\n(?:[\s\S]*?\n)??\s*\1(?=\n|$)/g, "$2");

const opensSubstitution = (text: string, at: number) =>
  /[$<>]/.test(text[at]) && text[at + 1] === "(";

const CASE = /(?<=(?:^|[;&|({\n]|\b(?:do|then|else))\s{0,40})case(?=\s)/y;
const ESAC = /\besac\b/y;
const startsAt = (word: RegExp, text: string, at: number) => {
  word.lastIndex = at;
  return word.test(text);
};

/** The index of what closes the quote, backtick or bracket at `at`; -1 when nothing does. */
function closing(text: string, at: number): number {
  const open = text[at];
  if (open === "'") return text.indexOf("'", at + 1);
  const close = open === "(" ? ")" : open;
  // A pattern in `case` ends in a bracket that closes nothing.
  let cases = 0;
  for (let i = at + 1; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (open === "(" && startsAt(CASE, text, i)) cases++;
    else if (cases > 0 && startsAt(ESAC, text, i)) cases--;
    else if (text[i] === close) {
      if (cases === 0) return i;
    }
    else if (open === "(" ? /['"`(]/.test(text[i]) : open === '"' && /[`$]/.test(text[i])) {
      if (text[i] === "$" && text[i + 1] !== "(") continue;
      i = closing(text, text[i] === "$" ? i + 1 : i);
      if (i < 0) return -1;
    }
  }
  return -1;
}

type Parsed = { words: string[]; substitutions: string[] };

function parse(text: string): Parsed[] {
  const commands: Parsed[] = [];
  let now: Parsed = { words: [], substitutions: [] };
  let word: string | null = null;
  let quoteEnd = -1;
  const add = (more: string) => (word = (word ?? "") + more);
  const endWord = () => {
    if (word !== null) now.words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (now.words.length + now.substitutions.length > 0) commands.push(now);
    now = { words: [], substitutions: [] };
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const quoted = i < quoteEnd;
    const from = opensSubstitution(text, i) && !(quoted && char !== "$") ? i + 1 : i;
    const end = from > i || /['"`]/.test(char) ? closing(text, from) : -1;
    if (i === quoteEnd) quoteEnd = -1;
    else if (char === "\\") {
      i++;
      if (text[i] !== "\n") add(text[i] ?? "");
    } else if (end > 0 && (char === "`" || from > i)) {
      now.substitutions.push(text.slice(from + 1, end));
      add("$()");
      i = end;
    } else if (quoted) add(char);
    else if (end > 0 && char === '"') {
      quoteEnd = end;
      add("");
    } else if (end > 0 && char === "'") {
      add(text.slice(i + 1, end));
      i = end;
    } else if (char === "&" && (/[<>]/.test(text[i - 1] ?? "") || text[i + 1] === ">")) add(char);
    else if (/[;&|()\n]/.test(char)) endCommand();
    else if (/\s/.test(char)) endWord();
    else if (char === "#" && word === null) {
      while (i + 1 < text.length && text[i + 1] !== "\n") i++;
    } else add(char);
  }
  endCommand();
  return commands;
}

export function commandsIn(
  command: string,
  cwd: string,
  known: ReadonlyMap<string, string> = new Map(),
): Command[] {
  const commands: Command[] = [];
  const variables = new Map(known);
  let dir = cwd;
  for (const parsed of parse(withoutHeredocs(command))) {
    for (const inner of parsed.substitutions) commands.push(...commandsIn(inner, dir, variables));
    const words = parsed.words.map((word) =>
      word.replace(/\$\{?(\w+)\}?/g, (use, name) => variables.get(name) ?? use),
    );
    while (/^\w+=/.test(words[0] ?? "") || PREFIXES.includes(words[0])) {
      const [, name, value] = /^(\w+)=([\s\S]*)$/.exec(words.shift() ?? "") ?? [];
      // An option may be set only in a branch that never runs, and --dry-run would hide a real push.
      if (name && value.trimStart().startsWith("-")) variables.delete(name);
      else if (name) variables.set(name, value);
    }
    if (words[0] === "cd" && words[1]) dir = resolve(dir, words[1]);
    if (words.length > 0) commands.push({ words, dir });
  }
  return commands;
}

export function gitCall({ words, dir }: Command) {
  if (words[0] !== "git") return null;
  let at = 1;
  while (words[at]?.startsWith("-")) {
    if (words[at] === "-C" && words[at + 1]) dir = resolve(dir, words[at + 1]);
    at += words[at] === "-C" || words[at] === "-c" ? 2 : 1;
  }
  return { dir, verb: words[at] ?? "", args: words.slice(at + 1) };
}

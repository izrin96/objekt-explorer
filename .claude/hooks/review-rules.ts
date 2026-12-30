import { resolve } from "node:path";

export type ReviewKind = "code" | "comments" | "interface";

export type Review = { kind: ReviewKind; base: string; head: string };

const REVIEW_LINE =
  /^\W*Reviewed: (code|comments|interface) ([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})\W*$/gm;

export function parseReviews(message: string): Review[] {
  return [...message.matchAll(REVIEW_LINE)].map(([, kind, base, head]) => ({
    kind: kind as ReviewKind,
    base,
    head,
  }));
}

export function mayReview(kind: ReviewKind, agentType: string): boolean {
  if (kind === "comments") return /(^|:)comment-sicko$/.test(agentType);
  if (kind === "interface") return agentType === "ui-reviewer";
  return agentType !== "ui-builder";
}

const PROSE = /\.mdx?$|^openspec\/|^\.agents\/|^\.claude\/skills\/|(^|\/)(bun\.lock|skills-lock\.json)$/;
const SOURCE = /\.(ts|tsx|mts|js|mjs|css|sql|sh)$/;
const SCREEN = /^apps\/web\/src\/(components|features|routes)\/.*\.tsx$|^apps\/web\/src\/.*\.css$/;
const TEXTS = /^apps\/web\/messages\//;
const COMMENT_START = /(^|[\s{(;,])(\/\/|\/\*)/;
const JSDOC_LINE = /^(?:  )* \* /;
const SQL_OR_SHELL_COMMENT = /^\s*(--|#) /;
const isComment = (line: string) =>
  COMMENT_START.test(line) || JSDOC_LINE.test(line) || SQL_OR_SHELL_COMMENT.test(line);

export function filesWithNewComments(diff: string): Set<string> {
  const files = new Set<string>();
  let file = "";
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ ")) file = line.slice(4).replace(/^b\//, "");
    else if (line.startsWith("+") && SOURCE.test(file) && isComment(line.slice(1))) {
      files.add(file);
    }
  }
  return files;
}

export function neededReviews(files: string[], commented: ReadonlySet<string>): ReviewKind[] {
  const changed = files.filter((file) => !PROSE.test(file));
  if (changed.length === 0) return [];
  const needed: ReviewKind[] = ["code"];
  if (changed.some((file) => commented.has(file))) needed.push("comments");
  if (changed.some((file) => TEXTS.test(file) || (SCREEN.test(file) && !/\.test\./.test(file)))) {
    needed.push("interface");
  }
  return needed;
}

/** `git checkout <name>` takes a branch or a file, so only a new branch is certain. */
type EarlierCheckout = { to: string; isNew: boolean };

export type GitStep =
  | { kind: "merge"; dir: string; moved?: EarlierCheckout; refs: string[] }
  | { kind: "push"; dir: string; moved?: EarlierCheckout; refspecs: string[]; all: boolean };

const VALUE_OPTIONS = new Set([
  ...["-m", "-F", "-s", "-X", "--message", "--file", "--strategy", "--strategy-option"],
  ...["-o", "--push-option", "--repo", "--receive-pack", "--into-name", "--cleanup"],
]);
const NOT_A_MERGE = ["--abort", "--continue", "--quit"];
const NOT_AN_UPDATE = ["-n", "--dry-run", "-d", "--delete"];
const PREFIXES = ["rtk", "bypass", "then", "do", "{", "!", "if"];

const withoutHeredocs = (command: string) =>
  command.replace(/<<-?\s*['"\\]?([\w-]+)['"]?([^\n]*)\n(?:[\s\S]*?\n)??\s*\1(?=\n|$)/g, "$2");

function words(segment: string): string[] {
  return (segment.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])+/g) ?? []).map((word) =>
    word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double, single) => double ?? single),
  );
}

function segments(command: string): string[] {
  const parts =
    withoutHeredocs(command).match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\\n|[^"'\n;&|()]|["'])+/g) ?? [];
  return parts.map((part) => part.trim()).filter(Boolean);
}

function operands(args: string[]): { options: string[]; values: string[] } {
  const options: string[] = [];
  const values: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (/^\d*[<>]/.test(arg)) break;
    if (!arg.startsWith("-")) values.push(arg);
    else {
      options.push(arg);
      if (VALUE_OPTIONS.has(arg)) i++;
    }
  }
  return { options, values };
}

export function gitSteps(command: string, cwd: string): GitStep[] {
  const steps: GitStep[] = [];
  let here = cwd;
  const moves = new Map<string, EarlierCheckout>();
  for (const segment of segments(command)) {
    const all = words(segment);
    while (/^\w+=/.test(all[0] ?? "") || PREFIXES.includes(all[0])) all.shift();
    if (all[0] === "cd" && all[1]) here = resolve(here, all[1]);
    if (all[0] !== "git") continue;
    let dir = here;
    let at = 1;
    while (all[at]?.startsWith("-")) {
      if (all[at] === "-C" && all[at + 1]) dir = resolve(dir, all[at + 1]);
      at += all[at] === "-C" || all[at] === "-c" ? 2 : 1;
    }
    const verb = all[at];
    const { options, values } = operands(all.slice(at + 1));
    const has = (names: string[]) => names.some((name) => options.includes(name));
    if (verb === "switch" || (verb === "checkout" && !has(["--"]))) {
      const isNew = has(["-b", "-B", "-c", "-C"]);
      if (has(["-"])) moves.delete(dir);
      else if (isNew || values.length === 1) moves.set(dir, { to: values[0], isNew });
    }
    const moved = moves.get(dir);
    if (verb === "merge" && !has(NOT_A_MERGE)) {
      steps.push({ kind: "merge", dir, moved, refs: values });
    }
    const [remote = "origin", ...refspecs] = values;
    const onlyTags = has(["--tags"]) && refspecs.length === 0;
    if (verb === "push" && remote === "origin" && !onlyTags && !has(NOT_AN_UPDATE)) {
      steps.push({ kind: "push", dir, moved, refspecs, all: has(["--all", "--mirror"]) });
    }
  }
  return steps;
}

export function refPushedToMain(
  step: Extract<GitStep, { kind: "push" }>,
  branch: string,
): string | null {
  if (step.all) return "main";
  if (step.refspecs.length === 0) return branch === "main" ? "main" : null;
  for (const refspec of step.refspecs) {
    const [from, to = from === "HEAD" ? branch : from] = refspec.replace(/^\+/, "").split(":");
    if (to === "main" || to === "refs/heads/main") return from || null;
  }
  return null;
}

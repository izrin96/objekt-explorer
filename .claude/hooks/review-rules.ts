export const REVIEW_KINDS = ["code", "comments", "interface"] as const;
export type ReviewKind = (typeof REVIEW_KINDS)[number];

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

export function mayReview(kind: ReviewKind, agentType: string, committed: boolean): boolean {
  if (committed) return false;
  if (kind === "comments") return /(^|:)comment-sicko$/.test(agentType);
  if (kind === "interface") return agentType === "ui-reviewer";
  return true;
}

const PROSE = /\.mdx?$|^openspec\/|^\.agents\/|^\.claude\/skills\/|(^|\/)(bun\.lock|skills-lock\.json)$/;
export const SOURCE = /\.(ts|tsx|mts|js|mjs|css|sql|sh)$/;
const SCREEN = /^apps\/web\/src\/(components|features|routes)\/.*\.tsx$|^apps\/web\/src\/.*\.css$/;
const TEXTS = /^apps\/web\/messages\//;

/** Whether a unified diff adds a line that holds a comment. */
export function addsComment(diff: string): boolean {
  return /^\+(?!\+\+ )(?:.*[\s{(;,])?(?:\/\/|\/\*|\*\s|--\s|#\s)/m.test(diff);
}

export function neededReviews(files: string[], commented: boolean): ReviewKind[] {
  const changed = files.filter((file) => !PROSE.test(file));
  if (changed.length === 0) return [];
  const needed: ReviewKind[] = ["code"];
  if (commented) needed.push("comments");
  if (changed.some((file) => TEXTS.test(file) || (SCREEN.test(file) && !/\.test\./.test(file)))) {
    needed.push("interface");
  }
  return needed;
}

export type GitStep =
  | { kind: "merge"; dir: string; onMain: boolean; refs: string[] }
  | { kind: "push"; dir: string; onMain: boolean; refspecs: string[]; all: boolean };

const VALUE_OPTIONS = new Set([
  ...["-m", "-F", "-s", "-X", "--message", "--file", "--strategy", "--strategy-option"],
  ...["-o", "--push-option", "--repo", "--receive-pack", "--into-name", "--cleanup"],
]);
const NOT_A_MERGE = new Set(["--abort", "--continue", "--quit"]);
const NOT_AN_UPDATE = new Set(["-n", "--dry-run", "-d", "--delete", "--tags"]);

function words(segment: string): string[] {
  return (segment.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s"'])+/g) ?? []).map((word) =>
    word.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, (_, double, single) => double ?? single),
  );
}

function segments(command: string): string[] {
  const parts = command.match(/(?:"(?:\\.|[^"\\])*"|'[^']*'|\\\n|[^"'\n;&|()]|["'])+/g) ?? [];
  return parts.map((part) => part.trim()).filter(Boolean);
}

function operands(args: string[]): { options: Set<string>; values: string[] } {
  const options = new Set<string>();
  const values: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (/^\d*[<>]/.test(arg)) break;
    if (!arg.startsWith("-")) values.push(arg);
    else {
      options.add(arg);
      if (VALUE_OPTIONS.has(arg)) i++;
    }
  }
  return { options, values };
}

/** `resolveDir` joins a `cd` or `-C` path onto the folder the command is in at that point. */
export function gitSteps(
  command: string,
  cwd: string,
  resolveDir: (from: string, to: string) => string,
): GitStep[] {
  const steps: GitStep[] = [];
  let here = cwd;
  const movedToMain = new Map<string, boolean>();
  for (const segment of segments(command)) {
    const all = words(segment);
    while (/^\w+=/.test(all[0] ?? "") || ["rtk", "bypass", "then", "do", "{", "!", "if"].includes(all[0])) {
      all.shift();
    }
    if (all[0] === "cd" && all[1]) here = resolveDir(here, all[1]);
    if (all[0] !== "git") continue;
    let dir = here;
    let at = 1;
    while (all[at]?.startsWith("-")) {
      if (all[at] === "-C" && all[at + 1]) dir = resolveDir(dir, all[at + 1]);
      at += all[at] === "-C" || all[at] === "-c" ? 2 : 1;
    }
    const { options, values } = operands(all.slice(at + 1));
    const has = (set: Set<string>) => [...options].some((option) => set.has(option));
    const verb = all[at];
    if ((verb === "checkout" || verb === "switch") && values.length > 0) {
      movedToMain.set(dir, values[0] === "main");
    }
    const onMain = movedToMain.get(dir) ?? false;
    if (verb === "merge" && !has(NOT_A_MERGE)) {
      steps.push({ kind: "merge", dir, onMain, refs: values });
    }
    if (verb === "push" && !has(NOT_AN_UPDATE)) {
      const everything = options.has("--all") || options.has("--mirror");
      steps.push({ kind: "push", dir, onMain, refspecs: values.slice(1), all: everything });
    }
  }
  return steps;
}

/** What a push of `refspecs` would put on the remote's main; null when it leaves main alone. */
export function pushedToMain(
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

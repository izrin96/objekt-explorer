import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  filesWithNewComments,
  gitSteps,
  mayReview,
  neededReviews,
  parseReviews,
  refPushedToMain,
} from "../../.claude/hooks/review-rules";
import { tempRepo } from "./temp-repo";

// a test here starts dozens of git and hook processes, past bun's 5 s default on a busy machine
setDefaultTimeout(30_000);

const steps = (command: string) => gitSteps(command, "/repo");

describe("reading the command", () => {
  test("finds a merge through cd, -C, an env prefix and a quoted message", () => {
    expect(
      steps(`cd ../other && A=1 git merge --no-ff topic -m "Merge; topic" 2>&1 | tail`),
    ).toEqual([{ kind: "merge", dir: "/other", moved: undefined, refs: ["topic"] }]);
    expect(steps("git checkout main && git -C /repo merge topic")).toEqual([
      { kind: "merge", dir: "/repo", moved: { to: "main", isNew: false }, refs: ["topic"] },
    ]);
  });

  test("leaves other git commands and quoted text alone", () => {
    expect(steps("git merge-base main x; git merge --abort; echo 'git merge topic'")).toEqual([]);
    expect(steps("git push --dry-run origin main")).toEqual([]);
    expect(steps("git push backup main; git push --tags")).toEqual([]);
    expect(steps("cat > a.md <<'EOF'\nit's\ngit merge topic\nEOF\ngit status")).toEqual([]);
    expect(steps("git checkout main -- a.ts && git merge topic")).toMatchObject([
      { moved: undefined },
    ]);
    expect(steps("git checkout -b wip && git merge topic")).toMatchObject([
      { moved: { to: "wip", isNew: true } },
    ]);
    expect(steps("git checkout topic && git checkout - && git merge topic")).toMatchObject([
      { moved: undefined },
    ]);
  });

  test("reads what a substitution runs, quotes and all", () => {
    const topic = [{ kind: "merge", dir: "/repo", refs: ["topic"] }];
    expect(steps('out=$(git merge "topic" 2>&1)')).toMatchObject(topic);
    expect(steps('echo "$(git merge "topic" 2>&1)" `date`')).toMatchObject(topic);
    expect(steps('cd /x; out=$(git -C "/repo" merge --no-ff topic)')).toMatchObject(topic);
    expect(steps('out=$(git push origin "topic:main")')).toMatchObject([
      { kind: "push", refspecs: ["topic:main"] },
    ]);
    expect(steps("echo '$(git merge topic)' \"\\$(git merge topic)\"")).toEqual([]);
    expect(steps("echo $(case x in x) git merge topic;; esac)")).toMatchObject(topic);
    expect(steps('echo "$(case x in (x) git merge topic;; esac)"')).toMatchObject(topic);
    expect(steps("git merge $(echo in case) topic")[0]).toMatchObject({ refs: ["$()", "topic"] });
  });

  test("a stray quote in a comment hides nothing", () => {
    expect(steps("# don't\ngit merge topic")).toMatchObject([{ kind: "merge" }]);
  });

  test("follows a folder kept in a variable, and reads past a $(…)", () => {
    expect(steps(`M=/main; W=$(git -C $M rev-parse HEAD); git -C $M merge topic`)).toMatchObject([
      { kind: "merge", dir: "/main", refs: ["topic"] },
    ]);
    expect(steps("git -C $UNKNOWN merge topic")).toMatchObject([{ dir: "/repo/$UNKNOWN" }]);
  });

  test("an option kept in a variable hides no merge or push", () => {
    const push = 'T=; if [ -n "$DRY" ]; then T=--dry-run; fi; git push origin $T topic:main';
    expect(steps(push)).toHaveLength(1);
    expect(steps('F=; [ -n "$X" ] && F=" --abort"; git merge $F topic')).toHaveLength(1);
  });

  test("a long quoted line is read in time", () => {
    const line = `echo "${"<(".repeat(60_000)}" && git merge topic`;
    expect(steps(line)).toHaveLength(1);
  });

  test("reads on after a heredoc", () => {
    expect(steps("cat <<\\END-MSG\ngit merge topic\nEND-MSG\ngit status")).toEqual([]);
    expect(steps("git commit -F - <<'EOF'\nMerge it's\nEOF\ngit merge topic")).toMatchObject([
      { kind: "merge", refs: ["topic"] },
    ]);
  });

  test("knows which push moves main", () => {
    const pushed = (command: string, branch: string) => {
      const [step] = steps(command);
      return step?.kind === "push" ? refPushedToMain(step, branch) : undefined;
    };
    expect(pushed("git push", "main")).toBe("main");
    expect(pushed("git push origin main", "topic")).toBe("main");
    expect(pushed("git push origin topic:main", "topic")).toBe("topic");
    expect(pushed("git push origin HEAD", "main")).toBe("HEAD");
    expect(pushed("git push -u origin topic", "topic")).toBeNull();
    expect(pushed("git push", "topic")).toBeNull();
  });
});

describe("what a change needs", () => {
  test("prose needs nothing, code a review, new comments and screens one more each", () => {
    const none = new Set<string>();
    const api = "packages/api/src/a.ts";
    expect(neededReviews(["openspec/specs/web-lists/spec.md", "AGENTS.md"], none)).toEqual([]);
    expect(neededReviews([api], none)).toEqual(["code"]);
    expect(neededReviews([api], new Set([api]))).toEqual(["code", "comments"]);
    expect(neededReviews(["apps/web/src/features/a/b.tsx"], none)).toEqual(["code", "interface"]);
    expect(neededReviews(["apps/web/messages/en.json"], none)).toEqual(["code", "interface"]);
    expect(neededReviews(["apps/web/src/features/a/b.test.tsx"], none)).toEqual(["code"]);
  });

  test("sees a comment only where a source file gains one", () => {
    const commented = (line: string, file = "a.ts") =>
      filesWithNewComments(`--- a/${file}\n+++ b/${file}\n${line}`).has(file);
    expect(commented("+  const a = 1; // why")).toBe(true);
    expect(commented("+/** What it does. */")).toBe(true);
    expect(commented("+   * More of it.")).toBe(true);
    expect(commented("+      {/* the frame */}", "a.tsx")).toBe(true);
    expect(commented("+-- why", "a.sql")).toBe(true);
    expect(commented("- // gone\n+const a = `https://x.y`;")).toBe(false);
    expect(commented('+import * as React from "react";')).toBe(false);
    expect(commented("+  * {", "a.css")).toBe(false);
    expect(commented("+// text", "a.md")).toBe(false);
  });

  test("only the right kind of agent counts as a reviewer", () => {
    expect(mayReview("code", "code-reviewer")).toBe(true);
    expect(mayReview("code", "general-purpose")).toBe(false);
    expect(mayReview("comments", "pstack:comment-sicko")).toBe(true);
    expect(mayReview("comments", "general-purpose")).toBe(false);
    expect(mayReview("interface", "ui-reviewer")).toBe(true);
    expect(mayReview("interface", "code-reviewer")).toBe(false);
  });

  test("reads the line with or without Markdown around it", () => {
    expect(parseReviews("Fine.\n\n**Reviewed: code abcdef1..1234567**\n")).toEqual([
      { kind: "code", base: "abcdef1", head: "1234567" },
    ]);
    expect(parseReviews("Reviewed: code main..topic")).toEqual([]);
  });
});

describe("in a repository", () => {
  const { dir: repo, git, commit, hook, remove } = tempRepo();
  let base = "";

  const run = (command: string) => hook("guard-merge.ts", { tool_input: { command } });
  const review = (kind: string, from: string, to: string, agent_type: string) =>
    hook("record-review.ts", {
      agent_type,
      last_assistant_message: `Clean.\n\nReviewed: ${kind} ${from}..${to}`,
    });

  beforeAll(() => {
    base = commit("start.ts");
    git("update-ref", "refs/remotes/origin/main", base);
  });
  afterAll(remove);

  test("a branch merges once both reviews are in, and later commits are named", () => {
    git("checkout", "-qb", "topic");
    commit("one.ts");
    const two = commit("two.ts");
    git("checkout", "-q", "main");

    const merge = `git merge --no-ff topic -m "Merge branch 'topic'"`;
    expect(run(merge)).toMatchObject({ code: 2 });
    expect(run(`git checkout one.ts && ${merge}`).code).toBe(2);
    expect(run(`git checkout topic && ${merge}`).code).toBe(0);
    expect(run(`git checkout -b wip && ${merge}`).code).toBe(0);

    expect(run(`cd / && out=$(git -C "${repo}" merge --no-ff "topic" 2>&1)`).code).toBe(2);
    expect(run('out=$(git push origin "topic:main")').code).toBe(2);

    review("code", git("rev-parse", `${two}~1`), two, "code-reviewer");
    expect(run(merge).err).toContain("code review");
    expect(run(merge).err).toMatch(/code review.*agent: \w+ one\.ts\n/);

    const refused = review("code", base, two, "general-purpose").out;
    expect(refused).toContain("start the code-reviewer agent");
    expect(refused).not.toContain("names the commits");
    writeFileSync(
      join(repo, ".git/agent-reviews/code-old-hook.json"),
      JSON.stringify({ kind: "code", base, head: two, agentType: "general-purpose" }),
    );
    expect(run(merge).err).toContain("code review");

    review("code", base, two, "code-reviewer");
    expect(run(merge).err).not.toContain("code review");
    expect(run(merge).err).toContain("comments review");

    expect(review("comments", base, two, "general-purpose").out).toContain("block");

    review("comments", base, two, "pstack:comment-sicko");
    expect(run(merge)).toEqual({ code: 0, out: "", err: "" });

    git("checkout", "-q", "topic");
    commit("fix.ts");
    git("checkout", "-q", "main");
    const later = run(merge);
    expect(later.code).toBe(0);
    expect(later.out).toContain("fix.ts");

    expect(run("git push origin topic:main").code).toBe(0);
    git("merge", "-q", "--ff-only", "topic");
    expect(run("git push origin main").code).toBe(0);
  });

  test("what the remote's main already holds needs no review", () => {
    git("checkout", "-qb", "elsewhere");
    const theirs = commit("theirs.ts");
    git("update-ref", "refs/remotes/origin/main", theirs);
    git("checkout", "-q", "main");
    expect(run("git merge --ff-only origin/main").code).toBe(0);
    git("merge", "-q", "--ff-only", "origin/main");
  });

  test("a reviewer may name a newer main as the base", () => {
    git("checkout", "-qb", "late", "main~1");
    const late = commit("late.ts");
    git("checkout", "-q", "main");
    review("code", git("rev-parse", "main"), late, "code-reviewer");
    review("comments", git("rev-parse", "main"), late, "pstack:comment-sicko");
    expect(run("git merge late").code).toBe(0);
  });

  test("a generated file is guarded in a worktree the session did not start in", () => {
    const edit = (path: string) =>
      hook("guard-generated.ts", { tool_input: { file_path: join(repo, path) } }).code;
    expect(edit("apps/web/src/paraglide/new/messages.js")).toBe(2);
    expect(edit("apps/web/src/new/page.tsx")).toBe(0);
  });

  test("a push stops at a commit made on main itself, unless the owner says so", () => {
    git("update-ref", "refs/remotes/origin/main", "main");
    commit("direct.ts");
    expect(run("git push origin main").err).toContain("direct.ts");
    expect(run("OWNER_SKIPS_REVIEW=1 git push origin main").code).toBe(0);
    expect(run("git push origin topic").code).toBe(0);
  });
});

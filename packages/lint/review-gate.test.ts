import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { plainEnv } from "../../.claude/hooks/git";
import {
  filesWithNewComments,
  gitSteps,
  mayReview,
  neededReviews,
  parseReviews,
  refPushedToMain,
} from "../../.claude/hooks/review-rules";

// a test here starts dozens of git and hook processes, past bun's 5 s default on a busy machine
setDefaultTimeout(30_000);

const hooks = join(import.meta.dir, "..", "..", ".claude", "hooks");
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

  test("only the right kind of agent reviews comments and screens", () => {
    expect(mayReview("code", "general-purpose")).toBe(true);
    expect(mayReview("code", "ui-builder")).toBe(false);
    expect(mayReview("comments", "pstack:comment-sicko")).toBe(true);
    expect(mayReview("comments", "general-purpose")).toBe(false);
    expect(mayReview("interface", "ui-reviewer")).toBe(true);
  });

  test("reads the line with or without Markdown around it", () => {
    expect(parseReviews("Fine.\n\n**Reviewed: code abcdef1..1234567**\n")).toEqual([
      { kind: "code", base: "abcdef1", head: "1234567" },
    ]);
    expect(parseReviews("Reviewed: code main..topic")).toEqual([]);
  });
});

describe("in a repository", () => {
  let repo = "";
  let base = "";

  const git = (...args: string[]) => {
    const run = Bun.spawnSync(
      [
        "git",
        "-c",
        "user.name=t",
        "-c",
        "user.email=t@t",
        "-c",
        "core.hooksPath=/dev/null",
        ...args,
      ],
      { cwd: repo, env: plainEnv() },
    );
    if (run.exitCode !== 0) throw new Error(run.stderr.toString());
    return run.stdout.toString().trim();
  };
  const commit = (file: string) => {
    writeFileSync(join(repo, file), `// ${crypto.randomUUID()}\n`);
    git("add", "-A");
    git("commit", "-qm", file);
    return git("rev-parse", "HEAD");
  };
  const hook = (name: string, input: object) => {
    const run = Bun.spawnSync(["bun", join(hooks, name)], {
      cwd: repo,
      env: plainEnv(),
      stdin: Buffer.from(JSON.stringify({ cwd: repo, ...input })),
    });
    return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
  };
  const run = (command: string) => hook("guard-merge.ts", { tool_input: { command } });
  const review = (kind: string, from: string, to: string, agent_type: string) =>
    hook("record-review.ts", {
      agent_type,
      last_assistant_message: `Clean.\n\nReviewed: ${kind} ${from}..${to}`,
    });

  beforeAll(() => {
    repo = mkdtempSync(join(tmpdir(), "review-gate-"));
    git("init", "-qb", "main");
    base = commit("start.ts");
    git("update-ref", "refs/remotes/origin/main", base);
  });
  afterAll(() => rmSync(repo, { recursive: true, force: true }));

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

    review("code", git("rev-parse", `${two}~1`), two, "general-purpose");
    expect(run(merge).err).toContain("code review");
    expect(run(merge).err).toMatch(/code review.*skill: \w+ one\.ts\n/);

    review("code", base, two, "general-purpose");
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
    review("code", git("rev-parse", "main"), late, "general-purpose");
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

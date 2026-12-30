import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { mapStrings, redactor, secretsIn } from "../../.claude/hooks/secret-rules";
import {
  handMadeWorktrees,
  hasOwnCommits,
  isDevServer,
  isInside,
  isWork,
  missingInOrcaCreate,
  processes,
  testDatabasesOf,
} from "../../.claude/hooks/workspace-rules";
import { tempRepo } from "./temp-repo";

// a test here starts dozens of git and hook processes, past bun's 5 s default on a busy machine
setDefaultTimeout(30_000);

const ENV = `
# DATABASE_URL="postgresql://postgres:oldPassw0rd@203.0.113.9:5432/main"
DATABASE_URL='postgresql://postgres:new%2FPassw0rd@203.0.113.7:5432/main?ssl=on' # production
REDIS_URL=redis://203.0.113.7:6379
export API_KEY=key-1234-abcd # paid
SHORT_KEY=abc123
RETRY_TOKENS=12345678
SITE_URL=https://example.test/a
CDP_URL=wss://browser.test/?token=browser-token-1
RPC_ENDPOINT=https://rpc.test/v2/a1b2c3d4e5f6a7b8c9d0e1f2
`;

describe("hiding secrets", () => {
  const redact = redactor(secretsIn(ENV));
  const hides = (env: string, text: string, example = "") =>
    redactor(secretsIn(env), example)(text);

  test("hides a value wherever it stands, commented-out ones too", () => {
    expect(redact("x=key-1234-abcd;")).toBe("x=[redacted API_KEY];");
    for (const secret of ["oldPassw0rd", "new%2FPassw0rd", "new/Passw0rd", "browser-token-1"]) {
      expect(redact(`<${secret}>`)).toMatch(/^<\[redacted \w+\]>$/);
    }
    expect(redact(encodeURIComponent("https://rpc.test/v2/a1b2c3d4e5f6a7b8c9d0e1f2"))).toBe(
      "[redacted RPC_ENDPOINT]",
    );
    const shown = redact(ENV);
    expect(shown).toContain('# DATABASE_URL="[redacted DATABASE_URL]"');
    expect(shown).toContain("REDIS_URL=[redacted REDIS_URL]");
    expect(shown).not.toContain("203.0.113");
  });

  test("hides a production address with another database after it", () => {
    expect(redact("postgresql://postgres:new%2FPassw0rd@203.0.113.7:5432/other")).toBe(
      "[redacted DATABASE_URL]/other",
    );
  });

  test("leaves short values, numbers, words, plain addresses and local logins alone", () => {
    const text = "abc123 12345678 https://example.test/a https://example.test/b";
    expect(redact(text)).toBe(text);
    const local = "DATABASE_URL=postgresql://postgres:Passw0rd-1@localhost:5432/copy";
    expect(hides(local, `${local} Passw0rd-1`)).toBe(`${local} Passw0rd-1`);
    expect(hides("SMOKE_PASSWORD=password", "the password field")).toBe("the password field");
    const keyed = "RPC=https://Hoster.test/a1b2c3d4e5f6a7b8c9d0e1f2";
    expect(hides(keyed, "https://x.test")).toBe("https://x.test");
  });

  test("hides an email address unless the repo publishes it", () => {
    const env = "SMOKE_EMAIL=me@home.test\nCONTACT_EMAIL=hello@site.test";
    expect(hides(env, "me@home.test hello@site.test", "MAIL_FROM=hello@site.test")).toBe(
      "[redacted SMOKE_EMAIL] hello@site.test",
    );
  });

  test("hides every form a value takes", () => {
    const value = 'ab"cd\\ef-1';
    expect(hides(`API_KEY='${value}'`, JSON.stringify({ key: value }))).toBe(
      '{"key":"[redacted API_KEY]"}',
    );
    const pem = `SIGN_KEY="-----BEGIN KEY-----\nMIIEvQIBADANBgkqhkiG9w0\nshort\n-----END KEY-----"`;
    expect(hides(pem, "12\tMIIEvQIBADANBgkqhkiG9w0")).toBe("12\t[redacted SIGN_KEY]");
    const proxy = "COSMO_PROXY=user:proxyPass9@10.1.2.3:8080";
    expect(hides(proxy, "proxyPass9 http://user:proxyPass9@10.1.2.3:8080/")).toBe(
      "[redacted COSMO_PROXY] http://[redacted COSMO_PROXY]/",
    );
  });

  test("keeps the shape of a result", () => {
    const result = { stdout: "key-1234-abcd", lines: 1, isImage: false, none: null, list: ["a"] };
    expect(mapStrings(result, redact)).toEqual({ ...result, stdout: "[redacted API_KEY]" });
  });
});

describe("making a workspace", () => {
  const missing = (command: string) => missingInOrcaCreate(command, "/repo");
  const byHand = (command: string) => handMadeWorktrees(command, "/repo");

  test("Orca needs the commit and the setup", () => {
    const flags = "--base-branch $(git rev-parse main) --setup run --json";
    expect(missing(`orca worktree create --name a ${flags} | head`)).toEqual([]);
    expect(missing("orca worktree create --name a --setup=run --base-branch=abc")).toEqual([]);
    expect(missing("cd /x && orca worktree create --name a --setup skip")).toEqual([
      "--base-branch <commit sha>",
      "--setup run",
    ]);
    const worker = "orca orchestration worker-start --task t --agent claude --worktree";
    expect(missing(`${worker} new-child --base-branch abc`)).toEqual(["--setup run"]);
    expect(missing(`${worker} current`)).toEqual([]);
    expect(missing("orca worktree create --help; orca worktree list")).toEqual([]);
  });

  test("a worktree made by hand is seen, a scratch checkout is free", () => {
    expect(byHand("M=/main; git -C $M worktree add -q -b a $M/a abc")).toEqual(["/main"]);
    expect(byHand("for n in a b; do git worktree add -b $n ../$n; done")).toEqual(["/repo"]);
    expect(byHand("git worktree add --detach /tmp/x abc; git worktree list")).toEqual([]);
  });

  test("a mention is not a command", () => {
    for (const mention of [
      "echo 'git worktree add x'; echo orca worktree create",
      'git commit -m "guard: git worktree add; orca worktree create"',
      "cat > a.md <<'EOF'\ngit worktree add x\norca worktree create --name a\nEOF",
      "rg 'git worktree add|orca worktree create' .",
    ]) {
      expect([...byHand(mention), ...missing(mention)]).toEqual([]);
    }
  });
});

describe("cleaning up a workspace", () => {
  test("takes the databases of this workspace only, and never a protected one", () => {
    const all = ["trade__x", "trade_row_hints__x", "trade", "main", "prodcopy", "prodcopy__x"];
    expect(testDatabasesOf("/w/trade", all)).toEqual(["trade__x"]);
    expect(testDatabasesOf("/w/trade-row-hints", all)).toEqual(["trade_row_hints__x"]);
    for (const folder of ["main", "prodcopy", "postgres"]) {
      expect(testDatabasesOf(`/w/${folder}`, all)).toEqual([]);
    }
  });

  test("tells a dev server from an idle shell and from another workspace", () => {
    const found = processes("p12\nczsh\nfcwd\nn/w/trade\np13\ncbun\nfcwd\nn/w/trade/apps/web\n");
    expect(found.map(isWork)).toEqual([false, true]);
    expect(found.map(isDevServer)).toEqual([false, true]);
    expect(isInside("/w/trade/apps", "/w/trade")).toBe(true);
    expect(isInside("/w/trade-row-hints", "/w/trade")).toBe(false);
  });

  test("a workspace that only followed main has no work of its own", () => {
    expect(hasOwnCommits(["merge main: Fast-forward", "branch: Created from 9270eaa"])).toBe(false);
    expect(hasOwnCommits(["commit (amend): a", "commit: a"])).toBe(true);
  });
});

describe("in a repository", () => {
  const { dir, git, commit, hook, remove } = tempRepo();
  afterAll(remove);

  const bin = mkdtempSync(join(tmpdir(), "fake-orca-"));
  afterAll(() => rmSync(bin, { recursive: true, force: true }));
  const list = [{ path: dir }, { path: `${dir}-done` }];
  const answer = JSON.stringify({ result: { repos: list, worktrees: list } });
  writeFileSync(join(bin, "orca"), `#!/bin/sh\necho '${answer}'\n`, { mode: 0o755 });
  const withOrca = { PATH: `${bin}:${process.env.PATH}` };
  const guard = (command: string) =>
    hook("guard-workspace.ts", { tool_input: { command } }, withOrca);

  test("a worktree by hand is refused only while Orca runs", () => {
    expect(guard("git worktree add -b a ../a")).toMatchObject({ code: 2 });
    expect(guard("git worktree add --detach ../a").code).toBe(0);
    expect(guard("cd /nowhere && git worktree add -b a ../a").code).toBe(0);
    writeFileSync(join(bin, "orca"), "#!/bin/sh\nexit 1\n");
    expect(guard("git worktree add -b a ../a").code).toBe(0);
    writeFileSync(join(bin, "orca"), `#!/bin/sh\necho '${answer}'\n`);
  });

  test("a merge into main names the workspaces that are done with, and no other", () => {
    const merged = (command = "git merge topic") => {
      const { out } = hook("finished-workspaces.ts", { tool_input: { command } }, withOrca);
      const told: string = out && JSON.parse(out).hookSpecificOutput.additionalContext;
      return [...told.matchAll(/^- (.+?): (.+)$/gm)].map(([, name, how]) => ({ name, how }));
    };
    commit("start.ts");
    const add = (name: string) => {
      const path = `${dir}-${name}`;
      git("worktree", "add", "-q", "-b", name, path);
      afterAll(() => rmSync(path, { recursive: true, force: true }));
      return path;
    };
    const work = (name: string) => {
      const path = add(name);
      writeFileSync(join(path, `${name}.ts`), name);
      git("-C", path, "add", "-A");
      git("-C", path, "commit", "-qm", name);
      git("merge", "-q", "--no-ff", "-m", name, name);
      return path;
    };
    add("fresh");
    expect(merged()).toEqual([]);

    const done = work("done");
    writeFileSync(join(work("untracked"), "notes.txt"), "");
    git("worktree", "lock", work("locked"));
    work("by-hand");
    git("-C", work("ahead"), "commit", "-qm", "more", "--allow-empty");
    git("-C", `${dir}-fresh`, "merge", "-q", "--ff-only", "main");
    const busy = Bun.spawn(["sleep", "30"], { cwd: work("busy") });

    expect(merged()).toEqual([
      { name: basename(`${dir}-by-hand`), how: `git worktree remove "${dir}-by-hand"` },
      {
        name: basename(done),
        how: `orca worktree rm --worktree "path:${done}" --run-hooks --delete-branch --json`,
      },
    ]);
    expect(merged("git push origin done")).toEqual([]);
    expect(merged("echo 'git merge topic'")).toEqual([]);
    busy.kill();
  });

  test("a result loses its secrets, a failed call is only reported", () => {
    writeFileSync(join(dir, ".env.local"), "API_KEY=key-1234-abcd\n");
    const redact = (input: object) => hook("redact-secrets.ts", input).out;
    const ran = {
      hook_event_name: "PostToolUse",
      tool_response: { stdout: "key-1234-abcd", n: 1 },
    };
    expect(JSON.parse(redact(ran)).hookSpecificOutput.updatedToolOutput).toEqual({
      stdout: "[redacted API_KEY]",
      n: 1,
    });
    expect(redact({ ...ran, tool_response: { stdout: "fine" } })).toBe("");
    const failed = redact({
      hook_event_name: "PostToolUseFailure",
      error: "Exit 1\nkey-1234-abcd",
    });
    expect(failed).toContain("API_KEY");
    expect(failed).not.toContain("key-1234-abcd");
  });

  test("an env file that can't be read is reported", () => {
    mkdirSync(join(dir, ".env"));
    const { out } = hook("redact-secrets.ts", {
      hook_event_name: "PostToolUse",
      tool_response: { stdout: "fine" },
    });
    expect(JSON.parse(out).hookSpecificOutput).toEqual({
      hookEventName: "PostToolUse",
      additionalContext: expect.stringContaining(join(dir, ".env")),
    });
    rmdirSync(join(dir, ".env"));
  });

  test("a hidden value is not written back over the real one", () => {
    const write = (content: string) =>
      hook("guard-generated.ts", { tool_input: { file_path: join(dir, ".env.local"), content } });
    expect(write("API_KEY=[redacted API_KEY]").code).toBe(2);
    expect(write("API_KEY=").code).toBe(0);
  });
});

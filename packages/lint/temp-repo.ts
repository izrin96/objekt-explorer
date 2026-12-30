import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { plainEnv } from "../../.claude/hooks/git";

const HOOKS = join(import.meta.dir, "..", "..", ".claude", "hooks");
const CONFIG = ["user.name=t", "user.email=t@t", "core.hooksPath=/dev/null"];

/** A git repository of its own for a test, and the agent hooks run inside it. */
export function tempRepo() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "agent-hooks-")));
  const git = (...args: string[]) => {
    const run = Bun.spawnSync(["git", ...CONFIG.flatMap((line) => ["-c", line]), ...args], {
      cwd: dir,
      env: plainEnv(),
    });
    if (run.exitCode !== 0) throw new Error(run.stderr.toString());
    return run.stdout.toString().trim();
  };
  const commit = (file: string) => {
    writeFileSync(join(dir, file), `// ${crypto.randomUUID()}\n`);
    git("add", "-A");
    git("commit", "-qm", file);
    return git("rev-parse", "HEAD");
  };
  const hook = (name: string, input: object, env: Record<string, string> = {}) => {
    const run = Bun.spawnSync(["bun", join(HOOKS, name)], {
      cwd: dir,
      env: { ...plainEnv(), CLAUDE_PROJECT_DIR: dir, ...env },
      stdin: Buffer.from(JSON.stringify({ cwd: dir, ...input })),
    });
    return { code: run.exitCode, out: run.stdout.toString(), err: run.stderr.toString() };
  };
  git("init", "-qb", "main");
  return { dir, git, commit, hook, remove: () => rmSync(dir, { recursive: true, force: true }) };
}

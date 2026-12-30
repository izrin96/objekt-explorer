import { afterAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { mapStrings, redactor, secretsIn } from "../../.claude/hooks/secret-rules";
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
  const redact = redactor(
    secretsIn(ENV),
    secretsIn("DATABASE_URL=postgres://postgres:postgres@localhost/main"),
  );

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

  test("leaves short values, numbers, plain addresses and local defaults alone", () => {
    const text = "abc123 12345678 https://example.test/a postgres";
    expect(redact(text)).toBe(text);
    const local = redactor(
      secretsIn(
        "DATABASE_URL=postgresql://postgres:postgres@localhost:5432/copy\nREDIS_URL=redis://127.0.0.1:6379",
      ),
      secretsIn("DATABASE_URL=postgres://postgres:postgres@localhost:5432/main"),
    );
    const addresses = "postgresql://postgres:postgres@localhost:5432/copy redis://127.0.0.1:6379";
    expect(local(addresses)).toBe(addresses);
  });

  test("keeps the shape of a result", () => {
    const result = { stdout: "key-1234-abcd", lines: 1, isImage: false, none: null, list: ["a"] };
    expect(mapStrings(result, redact)).toEqual({ ...result, stdout: "[redacted API_KEY]" });
  });
});

describe("in a repository", () => {
  const { dir, hook, remove } = tempRepo();
  afterAll(remove);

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

  test("a hidden value is not written back over the real one", () => {
    const write = (content: string) =>
      hook("guard-generated.ts", { tool_input: { file_path: join(dir, ".env.local"), content } });
    expect(write("API_KEY=[redacted API_KEY]").code).toBe(2);
    expect(write("API_KEY=").code).toBe(0);
  });
});

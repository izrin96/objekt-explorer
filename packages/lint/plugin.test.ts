import { expect, setDefaultTimeout, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// each test starts the CLI several times, about a second apiece on a CI runner, which runs past
// bun's 5 s default
setDefaultTimeout(30_000);

// oxlint's RuleTester refuses to run under Bun, so each case runs the real CLI over one file
const pluginPath = join(import.meta.dir, "plugin.ts");
const oxlintBin = join(dirname(require.resolve("oxlint/package.json")), "bin", "oxlint");

function lint(
  rule: string,
  code: string,
  filename = "case.tsx",
  files: Record<string, string> = {},
  options?: unknown,
): number {
  const dir = mkdtempSync(join(tmpdir(), "repo-lint-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  writeFileSync(
    join(dir, ".oxlintrc.json"),
    JSON.stringify({
      categories: { correctness: "off" },
      jsPlugins: [pluginPath],
      rules: { [`repo/${rule}`]: options ? ["error", options] : "error" },
    }),
  );
  mkdirSync(dirname(join(dir, filename)), { recursive: true });
  writeFileSync(join(dir, filename), code);
  const result = Bun.spawnSync(
    ["node", oxlintBin, "-c", join(dir, ".oxlintrc.json"), "--format", "json", join(dir, filename)],
    { cwd: import.meta.dir },
  );
  const report = JSON.parse(result.stdout.toString()) as { diagnostics: { code: string }[] };
  return report.diagnostics.filter((d) => d.code === `repo(${rule})`).length;
}

test("zod-namespace-import", () => {
  expect(lint("zod-namespace-import", 'import * as z from "zod";')).toBe(0);
  expect(lint("zod-namespace-import", 'import { ZodError } from "zod";')).toBe(0);
  expect(lint("zod-namespace-import", 'import { z } from "zod";')).toBe(1);
  expect(lint("zod-namespace-import", 'import { z, ZodError } from "zod/v4";')).toBe(1);
});

test("no-enum-or-class", () => {
  expect(lint("no-enum-or-class", "export class EncryptionError extends Error {}")).toBe(0);
  expect(lint("no-enum-or-class", "export const Kind = { A: 1 } as const;")).toBe(0);
  expect(lint("no-enum-or-class", "enum Kind { A }")).toBe(1);
  expect(lint("no-enum-or-class", "export class Store {}")).toBe(1);
  expect(lint("no-enum-or-class", "export const Store = class extends Base {};")).toBe(1);
});

test("no-as-child", () => {
  expect(lint("no-as-child", "<DialogTrigger render={<Button />} />")).toBe(0);
  expect(lint("no-as-child", "<DialogTrigger asChild><Button /></DialogTrigger>")).toBe(1);
});

test("suspense-queries-enabled", () => {
  expect(lint("suspense-queries-enabled", "useQuery({ queryKey: [1], enabled: false });")).toBe(0);
  expect(lint("suspense-queries-enabled", "useSuspenseQueries({ queries: [a, b] });")).toBe(0);
  expect(
    lint("suspense-queries-enabled", "useSuspenseQueries({ queries: [{ ...a, enabled: ok }] });"),
  ).toBe(1);
  expect(
    lint(
      "suspense-queries-enabled",
      "useSuspenseQueries({ queries: ids.map((id) => ({ ...q(id), enabled: !!id })) });",
    ),
  ).toBe(1);
});

test("store-selector", () => {
  const files = {
    "src/stores/settings.ts":
      "export const useSettings = create<S>()(persist(() => ({}), {}));\nexport function useColumns() {}\n",
    "src/features/search-store.ts": "export const useSearch = create(() => ({}));\n",
  };
  const check = (code: string) =>
    lint(
      "store-selector",
      `import { useSettings, useColumns } from "@/stores/settings";\nimport { useSearch as useFound } from "./search-store";\n${code}`,
      "src/features/case.tsx",
      files,
    );
  expect(check("useSettings((s) => s.columns);")).toBe(0);
  expect(check("useSettings.getState();")).toBe(0);
  expect(check("useColumns();")).toBe(0);
  expect(check("useSettings();")).toBe(1);
  expect(check("useFound();")).toBe(1);
});

test("no-subtle-token", () => {
  expect(lint("no-subtle-token", '<div className="bg-destructive/8 text-subtle" />')).toBe(0);
  expect(lint("no-subtle-token", '<div className="rounded bg-success-subtle" />')).toBe(1);
  expect(lint("no-subtle-token", "const c = `p-2 hover:text-warning-subtle`;")).toBe(1);
});

test("user-address-link-write", () => {
  const ok = "await db.update(userAddress).set({ bio: null }).where(w);";
  expect(lint("user-address-link-write", ok, "case.ts")).toBe(0);
  expect(lint("user-address-link-write", "await db.update(lists).set({ userId: id });")).toBe(0);
  expect(
    lint(
      "user-address-link-write",
      "await tx.update(userAddress).set({ userId: null }).where(w);",
      "case.ts",
    ),
  ).toBe(1);
  expect(
    lint(
      "user-address-link-write",
      "await tx.update(userAddress).set(to ? { userId: to } : { bio: null });",
      "case.ts",
    ),
  ).toBe(1);
  expect(
    lint(
      "user-address-link-write",
      "await db.insert(userAddress).values({ address, userId }).onConflictDoNothing();",
      "case.ts",
    ),
  ).toBe(1);
});

test("cron-safe-run", () => {
  const head = "const runA = safeRun('a', a);\n";
  expect(lint("cron-safe-run", `${head}crons.push(cron('* * * * *', runA));`, "case.ts")).toBe(0);
  expect(
    lint("cron-safe-run", "crons.push(cron('* * * * *', safeRun('b', () => b())));", "case.ts"),
  ).toBe(0);
  expect(lint("cron-safe-run", "crons.push(cron('* * * * *', runB));", "case.ts")).toBe(1);
  expect(lint("cron-safe-run", "cron('* * * * *', async () => b());", "case.ts")).toBe(1);
  expect(lint("cron-safe-run", "const run = safeRun(tag, a);", "case.ts")).toBe(1);
  expect(lint("cron-safe-run", "const run = safeRun('Price_History', a);", "case.ts")).toBe(1);
  expect(lint("cron-safe-run", "const run = safeRun(`a-${n}`, a);", "case.ts")).toBe(1);
});

test("no-promise-map", () => {
  const rule = "no-promise-map";
  expect(lint(rule, "const m = new Map<string, number>();", "case.ts")).toBe(0);
  expect(lint(rule, "const all: Promise<number>[] = [];", "case.ts")).toBe(0);
  expect(lint(rule, "const m = new Map<string, Promise<number>>();", "case.ts")).toBe(1);
  expect(lint(rule, "const m: Map<string, Promise<number>> = new Map();", "case.ts")).toBe(1);
  expect(lint(rule, "const m = new Map<string, Promise<number> | undefined>();", "case.ts")).toBe(
    1,
  );
});

test("no-arbitrary-spacing", () => {
  const rule = "no-arbitrary-spacing";
  expect(lint(rule, '<div className="p-2 gap-x-3 -mt-1 w-[10px]" />')).toBe(0);
  expect(
    lint(rule, '<div className="pt-[calc(1rem+2px)] gap-[var(--g)] m-[3cqi] p-[10dvh]" />'),
  ).toBe(0);
  expect(lint(rule, '<div className="flex p-[8px]" />')).toBe(1);
  expect(lint(rule, '<div className="md:gap-x-[0.5rem]" />')).toBe(1);
  expect(lint(rule, "const c = `flex -mt-[4px] ${x}`;")).toBe(1);
  expect(lint(rule, '<div className="space-y-[12px]" />')).toBe(1);
});

test("no-raw-palette", () => {
  const rule = "no-raw-palette";
  expect(lint(rule, '<div className="bg-muted text-destructive/50 border-input" />')).toBe(0);
  expect(lint(rule, '<div className="bg-red-500" />')).toBe(1);
  expect(lint(rule, '<div className="hover:text-zinc-400/50" />')).toBe(1);
  expect(lint(rule, "const c = `ring-blue-950 ${x}`;")).toBe(1);
  expect(lint(rule, '<div className="border-t-emerald-50" />')).toBe(1);
});

test("focus-ring-colour", () => {
  const rule = "focus-ring-colour";
  expect(lint(rule, '<div className="focus-visible:ring-ring focus-visible:ring-2" />')).toBe(0);
  expect(lint(rule, '<div className="ring-ring focus-visible:ring-[3px]" />')).toBe(0);
  expect(lint(rule, '<div className="after:ring-ring focus-visible:after:ring-2" />')).toBe(0);
  expect(lint(rule, '<div className="focus-visible:ring-0" />')).toBe(0);
  expect(lint(rule, '<div className="focus-visible:ring-2 focus-visible:ring-inset" />')).toBe(1);
  expect(lint(rule, '<div className="focus-visible:after:ring-2" />')).toBe(1);
  expect(lint(rule, '<div className="focus-within:ring" />')).toBe(1);
});

test("table-writer", () => {
  const rule = "table-writer";
  const options = {
    tables: [
      { table: "lists", ops: ["insert"], files: ["svc/create.ts"], why: "w" },
      { table: "user", ops: ["delete"], files: [], why: "w" },
      {
        table: "collections",
        column: "serialBatches",
        ops: ["update"],
        files: ["svc/**/batches.ts"],
        why: "w",
      },
    ],
  };
  const run = (code: string, file = "src/other.ts") => lint(rule, code, file, {}, options);
  expect(run("await db.insert(lists).values(v);", "svc/create.ts")).toBe(0);
  expect(run("await db.update(lists).set(v);")).toBe(0);
  expect(run("await db.insert(lists).values(v);")).toBe(1);
  expect(run("await tx.insert(schema.lists).values(v);")).toBe(1);
  expect(run("await tx.delete(user).where(w);", "svc/create.ts")).toBe(1);
  expect(run("await tx.update(user).set(v);")).toBe(0);
  expect(run("seen.delete(user);")).toBe(0);
  expect(run("await db.update(collections).set({ slug });")).toBe(0);
  expect(run("await db.update(collections).set({ serialBatches: b });")).toBe(1);
  expect(run("await db.update(collections).set({ serialBatches: b });", "svc/a/b/batches.ts")).toBe(
    0,
  );
});

test("sentry-init-scrubbed", () => {
  const rule = "sentry-init-scrubbed";
  expect(lint(rule, "Sentry.init({ dsn, beforeSend: (e) => e });", "case.ts")).toBe(0);
  expect(lint(rule, "Sentry.init({ dsn, ...shared });", "case.ts")).toBe(0);
  expect(lint(rule, "Sentry.init({ dsn });", "case.ts")).toBe(1);
  expect(lint(rule, 'import { init } from "@sentry/bun";\ninit({ dsn });', "case.ts")).toBe(1);
  expect(lint(rule, "init({ dsn });", "case.ts")).toBe(0);
});

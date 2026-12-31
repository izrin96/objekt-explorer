import { describe, expect, test } from "bun:test";
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { CANDIDATE_PAGE_SIZE, OFFER_SIDE_LIMIT } from "../api/src/schemas/offer";

const ROOT = join(import.meta.dir, "..", "..");

type PackageJson = {
  name?: string;
  type?: string;
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};

const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies"] as const;

const read = (path: string) => readFileSync(join(ROOT, path), "utf8");
const readJson = <T>(path: string) => JSON.parse(read(path)) as T;

function check(convention: string, problems: string[]) {
  if (problems.length > 0) {
    throw new Error(`${convention}\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  }
}

const rootPackage = readJson<
  PackageJson & {
    workspaces: { packages: string[]; catalog: Record<string, string>; catalogs: any };
  }
>("package.json");

const workspaces = rootPackage.workspaces.packages.flatMap((glob) => {
  const parent = glob.replace(/\/\*$/, "");
  return readdirSync(join(ROOT, parent), { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(join(ROOT, parent, e.name, "package.json")))
    .map((e) => {
      const dir = `${parent}/${e.name}`;
      return { dir, parent, base: e.name, pkg: readJson<PackageJson>(`${dir}/package.json`) };
    });
});

function walk(dir: string, skip: Set<string>, out: string[] = []) {
  for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!skip.has(e.name)) walk(join(dir, e.name), skip, out);
    } else {
      out.push(join(dir, e.name));
    }
  }
  return out;
}

const SKIP_DIRS = new Set(["node_modules", ".git", ".agents", ".claude", "dist", ".turbo"]);

describe("workspaces", () => {
  test("package name is the directory name (apps) or @repo/<directory> (packages)", () => {
    const problems = workspaces.flatMap(({ dir, parent, base, pkg }) => {
      const want = parent === "apps" ? base : `@repo/${base}`;
      return pkg.name === want
        ? []
        : [`${dir}/package.json is named "${pkg.name}", want "${want}"`];
    });
    check(
      'A workspace is named after its directory: "<dir>" under apps/, "@repo/<dir>" under packages/ (turbo --filter and imports rely on it).',
      problems,
    );
  });

  test("every workspace with TypeScript sources has an oxlint config and depends on @repo/lint", () => {
    const problems: string[] = [];
    for (const { dir, pkg } of workspaces) {
      const hasTs = walk(dir, SKIP_DIRS).some((f) => /\.(ts|tsx|mts)$/.test(f));
      if (!hasTs) continue;
      const config = pkg.type === "module" ? "oxlint.config.ts" : "oxlint.config.mts";
      if (!existsSync(join(ROOT, dir, config))) {
        problems.push(
          `${dir} needs ${config} (it ${pkg.type === "module" ? "has" : "lacks"} "type": "module")`,
        );
      }
      const dependsOnLint = DEP_FIELDS.some((f) => pkg[f]?.["@repo/lint"] !== undefined);
      if (pkg.name !== "@repo/lint" && !dependsOnLint) {
        problems.push(`${dir}/package.json does not depend on "@repo/lint"`);
      }
    }
    check(
      'Every package with TypeScript extends the shared oxlint baseline from its own config (oxlint.config.ts when package.json has "type": "module", else oxlint.config.mts) and depends on @repo/lint; without the config oxlint silently falls back to its built-in defaults.',
      problems,
    );
  });

  test("a dependency used by two or more workspaces comes from the root catalog", () => {
    const users = new Map<string, { where: string; range: string }[]>();
    for (const { dir, pkg } of [{ dir: ".", pkg: rootPackage as PackageJson }, ...workspaces]) {
      for (const field of DEP_FIELDS) {
        for (const [name, range] of Object.entries(pkg[field] ?? {})) {
          if (range.startsWith("workspace:")) continue;
          users.set(name, [...(users.get(name) ?? []), { where: `${dir} (${field})`, range }]);
        }
      }
    }
    const catalog = rootPackage.workspaces.catalog;
    const dev = rootPackage.workspaces.catalogs.dev as Record<string, string>;
    const problems: string[] = [];
    for (const [name, list] of users) {
      for (const { where, range } of list) {
        if (range === "catalog:") {
          if (!(name in catalog))
            problems.push(`${name} is "catalog:" in ${where} but not in the root catalog`);
        } else if (range === "catalog:dev") {
          if (!(name in dev))
            problems.push(`${name} is "catalog:dev" in ${where} but not in catalogs.dev`);
        } else if (list.length > 1) {
          problems.push(
            `${name} is "${range}" in ${where}; shared by ${list.length} workspaces, so use "catalog:" or "catalog:dev"`,
          );
        }
      }
    }
    check(
      'Shared dependency versions are pinned once in the root package.json bun catalog ("catalog" for dependencies, "catalogs.dev" for dev ones); a package that shares a dependency with another writes "catalog:" / "catalog:dev", never its own range.',
      problems,
    );
  });

  test("nothing depends on prettier or @biomejs/*", () => {
    const problems: string[] = [];
    for (const { dir, pkg } of [{ dir: ".", pkg: rootPackage as PackageJson }, ...workspaces]) {
      for (const field of [...DEP_FIELDS, "peerDependencies"] as const) {
        for (const name of Object.keys(pkg[field] ?? {})) {
          if (name === "prettier" || name.startsWith("@biomejs/")) {
            problems.push(`${dir}/package.json ${field} lists ${name}`);
          }
        }
      }
    }
    check("oxfmt formats everything (oxfmt.config.ts); do not add Prettier or Biome.", problems);
  });

  test("scripts that pass --env-file pass ../../.env then ../../.env.local", () => {
    const problems: string[] = [];
    for (const { dir, pkg } of [{ dir: ".", pkg: rootPackage as PackageJson }, ...workspaces]) {
      for (const [script, command] of Object.entries(pkg.scripts ?? {})) {
        const flags = command.match(/--env-file=\S+/g);
        if (!flags) continue;
        if (flags.join(" ") !== "--env-file=../../.env --env-file=../../.env.local") {
          problems.push(`${dir} script "${script}" passes: ${flags.join(" ")}`);
        }
      }
    }
    check(
      "The single root .env is shared by every app and an optional gitignored root .env.local overrides it per variable (a local DATABASE_URL keeps dev servers and db:* scripts off production). A script that loads env files passes both, in that order: --env-file=../../.env --env-file=../../.env.local.",
      problems,
    );
  });
});

describe("agent files", () => {
  test("every AGENTS.md has a sibling CLAUDE.md that imports it", () => {
    const agents = walk(".", SKIP_DIRS).filter(
      (f) => f.endsWith("/AGENTS.md") || f === "AGENTS.md",
    );
    expect(agents.length).toBeGreaterThan(0);
    const problems: string[] = [];
    for (const file of agents) {
      const claude = file.replace(/AGENTS\.md$/, "CLAUDE.md");
      if (!existsSync(join(ROOT, claude))) {
        problems.push(`${file} has no sibling ${claude}`);
        continue;
      }
      const content = read(claude);
      const ok =
        file === "AGENTS.md" ? content.startsWith("@AGENTS.md\n") : content === "@AGENTS.md\n";
      if (!ok)
        problems.push(
          `${claude} must be exactly "@AGENTS.md\\n"${file === "AGENTS.md" ? " as its first line" : ""}`,
        );
    }
    check(
      "Each AGENTS.md is the agent-neutral source of truth and a CLAUDE.md beside it holds only the line @AGENTS.md (the root one may carry extra rules after that line).",
      problems,
    );
  });

  test.each(["packages/api", "apps/worker"])(
    "the Domain docs table of %s lists every doc and its sections",
    (pkg) => {
      const rows = new Map(
        [...read(`${pkg}/AGENTS.md`).matchAll(/\| `docs\/(\S+\.md)`\s*\|\s*(.*?)\s*\|$/gm)].map(
          (m) => [m[1], m[2]],
        ),
      );
      const docs = readdirSync(join(ROOT, pkg, "docs"));
      expect(docs.length).toBeGreaterThan(0);
      const problems: string[] = [];
      for (const doc of new Set([...docs, ...rows.keys()])) {
        if (!docs.includes(doc!)) {
          problems.push(`docs/${doc} has a row but no file`);
          continue;
        }
        const sections = [...read(`${pkg}/docs/${doc}`).matchAll(/^## (.+)$/gm)]
          .map((m) => m[1])
          .join(", ");
        if (rows.get(doc) !== sections)
          problems.push(`docs/${doc}: the Sections cell must be "${sections}"`);
      }
      check(
        `The Domain docs table in ${pkg}/AGENTS.md is how an agent finds a section, so each docs/*.md has a row whose Sections cell is its ## headings in order.`,
        problems,
      );
    },
  );

  test("skills live once in .agents/skills, symlinked from .claude/skills and pinned in skills-lock.json", () => {
    const problems: string[] = [];
    const agentSkills = readdirSync(join(ROOT, ".agents/skills"), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    const isOpenSpec = (n: string) => n === "openspec" || n.startsWith("openspec-");
    const locked = Object.keys(readJson<{ skills: object }>("skills-lock.json").skills).sort();
    for (const name of agentSkills.filter((n) => !isOpenSpec(n) && !locked.includes(n))) {
      problems.push(`.agents/skills/${name} is not in skills-lock.json`);
    }
    for (const name of locked.filter((n) => !agentSkills.includes(n))) {
      problems.push(`skills-lock.json pins ${name} but .agents/skills/${name} is missing`);
    }

    const claudeSkills = readdirSync(join(ROOT, ".claude/skills"));
    for (const name of claudeSkills) {
      const path = join(ROOT, ".claude/skills", name);
      if (!lstatSync(path).isSymbolicLink()) {
        problems.push(`.claude/skills/${name} is not a symlink`);
      } else if (readlinkSync(path) !== `../../.agents/skills/${name}`) {
        problems.push(
          `.claude/skills/${name} points at ${readlinkSync(path)}, want ../../.agents/skills/${name}`,
        );
      }
    }
    for (const name of agentSkills.filter((n) => !claudeSkills.includes(n))) {
      problems.push(`.agents/skills/${name} has no .claude/skills/${name} symlink`);
    }
    check(
      "A skill lives once under .agents/skills/<name>, with .claude/skills/<name> a relative symlink to ../../.agents/skills/<name>. skills-lock.json pins every skill except the `openspec` and `openspec-*` ones, which are `openspec update` output.",
      problems,
    );
  });
});

describe("database migrations", () => {
  const INDEX_GRANDFATHERED = new Set(["20260720000000_add_members_column"]);
  const DROP_COLUMN_GRANDFATHERED = new Set<string>();

  const code = (sql: string) =>
    sql
      .split("\n")
      .map((l) => l.replace(/--.*$/, ""))
      .join("\n");

  test("indexer migrations create and drop indexes idempotently", () => {
    const problems: string[] = [];
    const base = "packages/db/indexer-migrations";
    for (const folder of readdirSync(join(ROOT, base))) {
      const file = `${base}/${folder}/migration.sql`;
      if (!existsSync(join(ROOT, file)) || INDEX_GRANDFATHERED.has(folder)) continue;
      const sql = code(read(file));
      for (const m of sql.matchAll(
        /CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:CONCURRENTLY\s+)?(?!IF NOT EXISTS)/gi,
      )) {
        problems.push(`${file}: "${m[0].trim()}" without IF NOT EXISTS`);
      }
      for (const m of sql.matchAll(/DROP\s+INDEX\s+(?:CONCURRENTLY\s+)?(?!IF EXISTS)/gi)) {
        problems.push(`${file}: "${m[0].trim()}" without IF EXISTS`);
      }
    }
    check(
      "Production builds indexer indexes by hand first (CREATE INDEX CONCURRENTLY), so an indexer migration must be a no-op there: write CREATE INDEX IF NOT EXISTS and DROP INDEX IF EXISTS. A migration that already shipped is never edited: add its folder name to INDEX_GRANDFATHERED.",
      problems,
    );
  });

  test("main migrations from 20261115 on drop columns with IF EXISTS", () => {
    const problems: string[] = [];
    const base = "packages/db/migrations";
    for (const folder of readdirSync(join(ROOT, base))) {
      if (folder < "20261115" || DROP_COLUMN_GRANDFATHERED.has(folder)) continue;
      const file = `${base}/${folder}/migration.sql`;
      if (!existsSync(join(ROOT, file))) continue;
      for (const m of code(read(file)).matchAll(/DROP\s+COLUMN\s+(?!IF EXISTS)/gi)) {
        problems.push(`${file}: "${m[0].trim()}" without IF EXISTS`);
      }
    }
    check(
      "A migration dated 20261115 or later that drops a column writes DROP COLUMN IF EXISTS, so it can be re-run after the column was dropped by hand ahead of the deploy. A shipped migration is never edited: add its folder name to DROP_COLUMN_GRANDFATHERED.",
      problems,
    );
  });
});

describe("web messages", () => {
  const load = (locale: string) =>
    readJson<Record<string, string>>(`apps/web/messages/${locale}.json`);
  const en = load("en");
  const placeholders = (value: string) =>
    [...new Set([...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

  test("the message compiler loads its plugins from node_modules", () => {
    const { modules } = readJson<{ modules: string[] }>("apps/web/project.inlang/settings.json");
    check(
      "project.inlang/settings.json names installed packages (./node_modules/...), never a URL: the compiler takes whatever page the CDN answers with, warns, and compiles no messages.",
      modules.filter((path) => !path.startsWith("./node_modules/")),
    );
  });

  test("en, ko and ja have the same keys", () => {
    const problems: string[] = [];
    const keys = (o: Record<string, string>) =>
      new Set(Object.keys(o).filter((k) => k !== "$schema"));
    const base = keys(en);
    for (const locale of ["ko", "ja"]) {
      const other = keys(load(locale));
      for (const k of base) if (!other.has(k)) problems.push(`${locale}.json lacks ${k}`);
      for (const k of other)
        if (!base.has(k)) problems.push(`${locale}.json has ${k}, which en.json lacks`);
    }
    check(
      "Every message exists in all three catalogues (apps/web/messages/{en,ko,ja}.json): add or remove a key in all of them.",
      problems,
    );
  });

  test("a key has the same {param} placeholders in every locale", () => {
    const problems: string[] = [];
    for (const locale of ["ko", "ja"]) {
      const other = load(locale);
      for (const [key, value] of Object.entries(en)) {
        if (typeof other[key] !== "string") continue;
        const want = placeholders(value).join(",");
        const got = placeholders(other[key]).join(",");
        if (want !== got)
          problems.push(`${locale}.json ${key}: {${got}} but en.json has {${want}}`);
      }
    }
    check(
      "A translation keeps exactly the {param} placeholders of the en.json message; the call site passes the same params to every locale.",
      problems,
    );
  });

  test("every message is used by the web app", () => {
    const used = new Set(
      walk("apps/web/src", new Set([...SKIP_DIRS, "paraglide"]))
        .filter((f) => /\.tsx?$/.test(f))
        .flatMap((f) => [...read(f).matchAll(/\bm\.(\w+)/g)].map((m) => m[1])),
    );
    const problems = Object.keys(en).filter((k) => k !== "$schema" && !used.has(k));
    check(
      "A message no code reads (as m.<key>) is deleted from en, ko and ja; when a change replaces messages, it removes the old keys in the same change.",
      problems,
    );
  });

  test('en.json never says "mutual"', () => {
    const problems = Object.entries(en)
      .filter(([, value]) => /\bmutual\b/i.test(value))
      .map(([key, value]) => `${key}: ${value}`);
    check(
      'Product copy says "Can swap", never "mutual" (the message keys keep the old name; the visible text does not).',
      problems,
    );
  });
});

describe("vendored ui components", () => {
  const UI = "apps/web/src/components/ui";
  const ui = (file: string) => read(`${UI}/${file}`);

  const edits: { file: string; edit: string; why: string; present: RegExp[]; absent?: RegExp[] }[] =
    [
      {
        file: "badge.tsx",
        edit: "error/info/success/warning variants add border-<token>/30 (dark /20)",
        why: "the tinted feedback chips get a visible edge in both themes (from the lab prototype, 81189a66)",
        present: [
          /border-destructive\/30[^"]*dark:border-destructive\/20/,
          /border-info\/30[^"]*dark:border-info\/20/,
          /border-success\/30[^"]*dark:border-success\/20/,
          /border-warning\/30[^"]*dark:border-warning\/20/,
        ],
      },
      {
        file: "color-picker.tsx",
        edit: 'hexToHsv expands a 3-digit hex with split("") instead of [...match[1]]',
        why: "oxlint's no-misused-spread is a correctness error, so the verbatim copy fails lint; same behaviour for hex digits",
        present: [/\.split\(""\)/],
        absent: [/\[\.\.\.match\[1\]\]/],
      },
      {
        file: "color-picker.tsx",
        edit: "ColorPickerArea's thumb takes aria-label/aria-valuetext from m.common_color_plane*() and sets aria-valuenow/min/max",
        why: "the registry hard-codes English and the area's props go to its outer div; ARIA requires aria-valuenow on a slider and axe flags the thumb without it",
        present: [
          /aria-label=\{m\.common_color_plane\(\)\}/,
          /aria-valuetext=\{m\.common_color_plane_value\(/,
          /aria-valuenow=/,
          /aria-valuemin=/,
          /aria-valuemax=/,
        ],
      },
      {
        file: "command.tsx",
        edit: "CommandInput destructures placeholder without a `= undefined` default",
        why: "oxlint's no-useless-default-assignment is a correctness error, so the verbatim copy fails lint; same behaviour",
        present: [/\n\s+placeholder,\n/],
        absent: [/placeholder\s*=\s*undefined/],
      },
      {
        file: "popover.tsx",
        edit: "padding prop on PopoverPopup via a VIEWPORT_PADDING map",
        why: "cnippet pads the popup's viewport, so a caller's own p-* doubled the inset; callers pick default/sm/none instead",
        present: [
          /const VIEWPORT_PADDING\b/,
          /VIEWPORT_PADDING\[padding\]/,
          /padding\?: keyof typeof VIEWPORT_PADDING/,
        ],
      },
      {
        file: "select.tsx",
        edit: "min-w-36 removed from selectTriggerVariants",
        why: "the intrinsic 144px minimum made the Currency select overflow the Create list dialog; callers size the trigger",
        present: [/selectTriggerVariants/],
        absent: [/min-w-36/],
      },
      {
        file: "select.tsx",
        edit: "SelectGroupLabel accepts className and merges it with cn()",
        why: "the registry spread props after its own className, so a passed class replaced the base styles (the sticky artist group label needs it)",
        present: [
          /function SelectGroupLabel\(\{\s*className,\s*\.\.\.props\s*\}/,
          /cn\("[^"]*",\s*className\)/,
        ],
      },
      {
        file: "toggle.tsx",
        edit: "pressed text is data-pressed:text-foreground, not data-pressed:text-accent-foreground",
        why: "our --accent-foreground is indigo (cnippet's is neutral), which tinted every pressed toggle's label",
        present: [/data-pressed:text-foreground/],
        absent: [/data-pressed:text-accent-foreground/],
      },
      ...["dialog.tsx", "sheet.tsx", "drawer.tsx"].map((file) => ({
        file,
        edit: 'the corner Close button aria-label is m.common_modal_close(), not "Close"',
        why: 'the registry hard-codes English, so ja/ko screen readers heard "Close"; DrawerPopup has no closeProps to fix it per call site',
        present: [
          /aria-label=\{m\.common_modal_close\(\)\}/,
          /import \{ m \} from "@\/paraglide\/messages"/,
        ],
        absent: [/aria-label="Close"/],
      })),
    ];

  test("every local edit to a vendored ui file is still applied", () => {
    const problems: string[] = [];
    for (const { file, edit, why, present, absent = [] } of edits) {
      const source = ui(file);
      for (const re of present)
        if (!re.test(source))
          problems.push(`${file} lost its local edit "${edit}" (${why}; expected ${re})`);
      for (const re of absent)
        if (re.test(source))
          problems.push(`${file} reverted its local edit "${edit}" (${why}; found ${re})`);
    }
    check(
      `Files under ${UI} are vendored registry copies kept verbatim except for the edits listed in this test; re-apply them after a "shadcn add --overwrite". A new local edit gets an entry here with its reason.`,
      problems,
    );
  });

  test("no cnippet variant (v-*.tsx) is copied into components/ui", () => {
    const problems = readdirSync(join(ROOT, UI))
      .filter((f) => /^v-.*\.tsx$/.test(f))
      .map((f) => `${UI}/${f}`);
    check(
      "A cnippet usage variant (v-<component>-<n>.tsx) is a composition: it belongs in features/* or components/shared/*, never in components/ui, which holds registry primitives only.",
      problems,
    );
  });
});

describe("web loading skeletons", () => {
  const SRC = "apps/web/src";
  const HEAVY =
    /^(recharts$|apps\/web\/src\/(components\/ui\/chart|features\/objekt\/drawer\/(index|body))\.tsx$)/;

  const resolve = (from: string, specifier: string) => {
    const base = specifier.startsWith("@/")
      ? join(SRC, specifier.slice(2))
      : specifier.startsWith(".")
        ? join(dirname(from), specifier)
        : null;
    if (base === null) return specifier;
    const files = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map((end) => `${base}${end}`);
    return files.find(
      (file) => existsSync(join(ROOT, file)) && lstatSync(join(ROOT, file)).isFile(),
    );
  };

  const importsOf = (file: string) =>
    new Bun.Transpiler({ loader: file.endsWith(".tsx") ? "tsx" : "ts" })
      .scanImports(read(file))
      .filter((found) => found.kind === "import-statement")
      .flatMap((found) => resolve(file, found.path) ?? []);

  test("the profile skeleton reaches neither the charts nor the objekt drawer", () => {
    const start = `${SRC}/features/profile/profile-pending.tsx`;
    const from = new Map<string, string | null>([[start, null]]);
    const problems: string[] = [];
    for (const [file] of from) {
      if (HEAVY.test(file)) {
        const path: string[] = [];
        for (let at: string | null = file; at !== null; at = from.get(at) ?? null) path.unshift(at);
        problems.push(path.join(" -> "));
      } else if (file.startsWith(SRC) && /\.tsx?$/.test(file)) {
        for (const next of importsOf(file)) if (!from.has(next)) from.set(next, file);
      }
    }
    expect(from.size).toBeGreaterThan(20);
    check(
      "The profile skeleton's chunk has to arrive before anything shows, so it imports light files only: move the shared part out of the heavy one.",
      problems,
    );
  });
});

describe("offer limits", () => {
  test("OFFER_SIDE_LIMIT does not exceed CANDIDATE_PAGE_SIZE", () => {
    expect(
      OFFER_SIDE_LIMIT <= CANDIDATE_PAGE_SIZE,
      `OFFER_SIDE_LIMIT (${OFFER_SIDE_LIMIT}) must be <= CANDIDATE_PAGE_SIZE (${CANDIDATE_PAGE_SIZE}) in ${relative(ROOT, join(ROOT, "packages/api/src/schemas/offer.ts"))}: a counter's give picks take their flags from one unpaged offer.candidates read of at most CANDIDATE_PAGE_SIZE rows, so a side limit above it would let picks go unflagged. Raise both together, or virtualise the offer grids first.`,
    ).toBe(true);
  });
});

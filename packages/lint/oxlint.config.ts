import { fileURLToPath } from "node:url";

import { defineConfig } from "oxlint";

type Options = {
  paths: { name: string; importNames?: string[]; allowTypeImports: boolean; message: string }[];
  patterns: { group: string[]; allowTypeImports: boolean; message: string }[];
};

// the server-only clients a browser-safe or pure module must not value-import
export const SERVER_PATHS = [
  { name: "pg" },
  { name: "bun", importNames: ["RedisClient", "S3Client"] },
  { name: "drizzle-orm/node-postgres" },
];

// `**/server` alone would also match the `@orpc/server` package
export const SERVER_GROUPS = [
  "@repo/db",
  "@repo/db/**",
  "@repo/*/server",
  "./server",
  "../server",
  "**/server/**",
];

// a test never touches the database, Redis, the Cosmo API or the environment (the root .env is production)
const TEST_MESSAGE =
  "Tests cover pure modules only: the root .env is production, so a test never touches the database, Redis, the Cosmo API or env. Move the logic into a module with no server, database or env imports and test that.";

const NON_SERVER_MESSAGE =
  "Code that needs the server (database, Redis, secrets, process.env) lives in `src/server/`; the rest of this package is shared with the browser. Move this module into `src/server/`, or import only types from here.";

export const TEST_IMPORT_RULE: ["error", Options] = [
  "error",
  {
    paths: SERVER_PATHS.map((path) => ({ ...path, allowTypeImports: true, message: TEST_MESSAGE })),
    patterns: [
      {
        group: [...SERVER_GROUPS, "**/env", "**/env/**"],
        allowTypeImports: true,
        message: TEST_MESSAGE,
      },
    ],
  },
];

// outside src/server/, a shared package is bundled into the browser too
export const NON_SERVER_IMPORT_RULE: ["error", Options] = [
  "error",
  {
    paths: SERVER_PATHS.map((path) => ({
      ...path,
      allowTypeImports: true,
      message: NON_SERVER_MESSAGE,
    })),
    patterns: [{ group: SERVER_GROUPS, allowTypeImports: true, message: NON_SERVER_MESSAGE }],
  },
];

const TRADE_POST_WRITER = "packages/api/src/services/list/shared.ts";

// the one place that keeps each table's invariants; an empty list is nowhere
const TABLE_WRITERS = [
  {
    table: "lists",
    ops: ["insert"],
    files: ["packages/api/src/services/list/create.ts"],
    why: "a list is created through services/list/create.ts, which sets its owner, slug and limits.",
  },
  {
    table: "tradePost",
    ops: ["insert"],
    files: [TRADE_POST_WRITER],
    why: "a trade post row is planned and written through services/list/shared.ts, which keeps its stable ids.",
  },
  {
    table: "addressLinkEvent",
    ops: ["update", "delete"],
    files: [],
    why: "address_link_event is an append-only history of who linked an address: insert only, from services/account/cosmo-link.ts or services/moderation/links.ts.",
  },
  {
    table: "user",
    ops: ["delete"],
    files: [],
    why: "a user is anonymized (services/account/anonymize.ts), never deleted: other people's lists, offers and chats reference the row.",
  },
  {
    table: "cosmoObjekt",
    ops: ["delete"],
    files: [],
    why: "cosmo_objekt rows are Cosmo's record of an objekt and are replaced by the sync, never deleted.",
  },
  {
    table: "cosmoTransferable",
    ops: ["delete"],
    files: [],
    why: "cosmo_transferable rows are Cosmo's record and are replaced by the sync, never deleted.",
  },
  {
    table: "collections",
    column: "serialBatches",
    ops: ["insert", "update"],
    files: [
      "apps/worker/src/job/serial-batches.ts",
      "apps/worker/src/script/backfill-offline-serials.ts",
    ],
    why: "serial batches are written only by the steps in job/serial-batches.ts (the backfill script runs them once); change a step there, not at a caller.",
  },
  {
    table: "modAudit",
    ops: ["insert"],
    files: [
      "packages/api/src/services/moderation/core.ts",
      "apps/worker/src/job/collection-media/resolve.ts",
    ],
    why: "a mod_audit row records a moderator action: written by services/moderation/core.ts, or by the collection-media resolve step for a media change.",
  },
];

export default defineConfig({
  plugins: ["react", "import"],
  // absolute, since a config that extends this one would resolve a relative path against itself
  jsPlugins: [fileURLToPath(new URL("./plugin.ts", import.meta.url))],
  options: {
    typeAware: true,
  },
  categories: {
    correctness: "error",
  },
  overrides: [
    {
      files: ["**/*.test.ts", "**/*.test.tsx"],
      rules: { "no-restricted-imports": TEST_IMPORT_RULE },
    },
  ],
  rules: {
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "off",
    "react/jsx-key": "warn",
    "react/set-state-in-effect": "error",
    "react/refs": "error",
    "react/incompatible-library": "warn",
    "eslint/no-unused-vars": "off",
    "typescript/consistent-type-imports": [
      "warn",
      {
        fixStyle: "inline-type-imports",
      },
    ],
    "typescript/unbound-method": "off",
    "typescript/restrict-template-expressions": "off",
    "import/no-duplicates": "error",
    // type-only cycles are erased at build time and cost nothing at runtime
    "import/no-cycle": ["error", { ignoreTypes: true }],
    "oxc/no-map-spread": "warn",
    "repo/zod-namespace-import": "error",
    "repo/no-enum-or-class": "error",
    "repo/user-address-link-write": "error",
    "repo/sentry-init-scrubbed": "error",
    "repo/table-writer": ["error", { tables: TABLE_WRITERS }],
  },
});

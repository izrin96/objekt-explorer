import baseConfig, { TEST_IMPORT_RULE } from "@repo/lint/oxlint.config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  ignorePatterns: ["node_modules", ".turbo", "dist"],
  overrides: [
    {
      files: ["src/routers/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                group: ["@repo/db", "@repo/db/**"],
                message:
                  "A router checks input and the caller, then calls a service: database reads and writes live in src/services/.",
              },
              {
                group: ["drizzle-orm", "drizzle-orm/**"],
                allowTypeImports: true,
                message:
                  "A router does not build queries: drizzle-orm belongs in src/services/ (type imports are fine).",
              },
            ],
          },
        ],
      },
    },
    {
      // the web imports schemas into the browser, so they stay free of server code and slug helpers
      files: ["src/schemas/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              {
                name: "slugify",
                allowTypeImports: true,
                message:
                  "Schemas are shared with the browser and hold no behaviour: validate shape only, and slugify in src/lib/ or a service.",
              },
            ],
            patterns: [
              {
                group: ["../lib/**", "../../lib/**", "../services/**", "../../services/**"],
                allowTypeImports: true,
                message:
                  "A schema describes data and imports no lib or service code (the web bundles schemas): put the shared value in src/constants.ts or move the check out of the schema.",
              },
            ],
          },
        ],
      },
    },
    {
      // the router and schema overrides above replace the base test-import ban, so tests get it back
      files: ["src/routers/**/*.test.ts", "src/schemas/**/*.test.ts"],
      rules: { "no-restricted-imports": TEST_IMPORT_RULE },
    },
    {
      // the only writers of user_address.user_id, each recording address_link_event
      files: [
        "src/services/account/cosmo-link.ts",
        "src/services/moderation/links.ts",
        "src/services/account/anonymize.ts",
      ],
      rules: { "repo/user-address-link-write": "off" },
    },
  ],
});

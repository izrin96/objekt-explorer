import baseConfig, { NON_SERVER_IMPORT_RULE, TEST_IMPORT_RULE } from "@repo/lint/oxlint.config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  ignorePatterns: ["node_modules", ".turbo", "dist"],
  overrides: [
    { files: ["src/**"], rules: { "no-restricted-imports": NON_SERVER_IMPORT_RULE } },
    { files: ["src/server/**"], rules: { "no-restricted-imports": "off" } },
    {
      files: ["**/*.test.ts", "**/*.test.tsx"],
      rules: { "no-restricted-imports": TEST_IMPORT_RULE },
    },
  ],
});

import baseConfig from "@repo/lint/oxlint.config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [baseConfig],
  ignorePatterns: ["node_modules", ".turbo", "dist"],
  rules: {
    "repo/cron-safe-run": "error",
    "repo/no-promise-map": "error",
    "no-console": "error",
  },
  overrides: [
    {
      files: ["src/lib/shared-promises.ts"],
      rules: { "repo/no-promise-map": "off" },
    },
    {
      // a script's output is the point; log.ts is the sink every job logs through
      files: ["src/script/**", "src/lib/log.ts"],
      rules: { "no-console": "off" },
    },
  ],
});

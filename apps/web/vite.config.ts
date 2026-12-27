import { cpSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";

import { paraglideVitePlugin } from "@inlang/paraglide-js";
import babel from "@rolldown/plugin-babel";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

import { FONT_PACKAGES, parseFontFaces } from "./src/lib/server/og/fonts";

function sourceMapUpload() {
  const { SENTRY_AUTH_TOKEN, SENTRY_URL, SENTRY_ORG, SENTRY_PROJECT, SENTRY_RELEASE } = process.env;
  if (!SENTRY_AUTH_TOKEN || !SENTRY_ORG || !SENTRY_PROJECT || !SENTRY_RELEASE) return null;
  return sentryVitePlugin({
    url: SENTRY_URL || undefined,
    authToken: SENTRY_AUTH_TOKEN,
    org: SENTRY_ORG,
    project: SENTRY_PROJECT,
    // the server reads SENTRY_RELEASE at runtime and hands it to the browser; the Docker build has
    // no .git to read commits from
    release: { name: SENTRY_RELEASE, inject: false, setCommits: false, deploy: false },
    // maps must never land in dist: server.ts serves all of dist/client
    sourcemaps: { delete: true },
    telemetry: false,
  });
}

/**
 * The image ships `dist` without node_modules, so what the card renderer opens from disk goes into
 * `dist/server/node_modules`: the native addon for the machine that builds, and the font files.
 */
function ogRuntimeFiles(): Plugin {
  return {
    name: "og-runtime-files",
    apply: "build",
    applyToEnvironment: (environment) => environment.name === "ssr",
    writeBundle({ dir }) {
      const { resolve } = createRequire(import.meta.url);
      const copy = (name: string, from: string, file = "") =>
        cpSync(join(from, file), join(dir!, "node_modules", name, file), {
          recursive: true,
          dereference: true,
        });

      const libc = process.platform === "linux" ? "-gnu" : "";
      const addon = `@takumi-rs/core-${process.platform}-${process.arch}${libc}`;
      const fromCore = createRequire(resolve("@takumi-rs/core"));
      copy(addon, dirname(fromCore.resolve(`${addon}/package.json`)));

      for (const { name, css } of FONT_PACKAGES) {
        const root = dirname(resolve(`${name}/package.json`));
        const stylesheet = resolve(`${name}/${css}`);
        const folder = relative(root, dirname(stylesheet));
        const faces = parseFontFaces(readFileSync(stylesheet, "utf8"));
        for (const file of ["package.json", "LICENSE", relative(root, stylesheet)])
          copy(name, root, file);
        for (const face of faces) copy(name, root, join(folder, face.file));
      }
    },
  };
}

export default defineConfig(({ command }) => {
  const uploadPlugins = command === "build" ? sourceMapUpload() : null;
  return {
    server: {
      port: 3200,
      proxy: {
        "/connection": { target: "http://localhost:8000", ws: true },
      },
    },
    build: {
      chunkSizeWarningLimit: 1600,
      rolldownOptions: {
        output: {
          minify: true,
          codeSplitting: {
            groups: [
              {
                name: "vendor",
                test: /node_modules[\\/]react(-dom)?[\\/]/,
                priority: 20,
              },
              {
                name: "base-ui",
                test: /node_modules[\\/]@base-ui[\\/]/,
                priority: 15,
              },
            ],
          },
        },
        external: ["bun"],
        onLog(level, log, defaultHandler) {
          // a warning by default: when paraglide can't load its plugin it compiles no messages, and
          // the build would end well with no text in it
          if (log.code === "IMPORT_IS_UNDEFINED") throw new Error(log.message);
          defaultHandler(level, log);
        },
      },
    },
    ssr: {
      noExternal: command === "build" ? true : undefined,
      external: ["bun"],
    },
    optimizeDeps: {
      exclude: ["bun"],
      // found late through server-function files; listing them up front stops a mid-session
      // re-bundle that leaves open tabs importing renamed chunks
      include: ["drizzle-orm", "drizzle-orm/node-postgres", "drizzle-orm/pg-core"],
    },
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [
      paraglideVitePlugin({
        project: "./project.inlang",
        outdir: "./src/paraglide",
        outputStructure: "message-modules",
        cookieName: "PARAGLIDE_LOCALE",
        strategy: ["cookie", "baseLocale"],
      }),
      tailwindcss(),
      tanstackStart({
        srcDirectory: "src",
        router: {
          // the plugin splits only component, errorComponent and notFoundComponent by default, so
          // a route's pendingComponent pulled its whole import chain into the entry chunk
          codeSplittingOptions: {
            defaultBehavior: [
              ["component"],
              ["pendingComponent"],
              ["errorComponent"],
              ["notFoundComponent"],
            ],
          },
        },
        importProtection: {
          // workspace packages resolve outside the vite root, so their importers
          // are matched by absolute path
          include: ["src/**", /\/packages\/[^/]+\/src\//],
          client: {
            specifiers: [
              "bun",
              "pg",
              "drizzle-orm/node-postgres",
              "@better-auth/**",
              // better-auth's client entries are `better-auth/react` and `better-auth/client/*`
              /^better-auth(?!\/(react|client)(\/|$))(\/|$)/,
            ],
            // setting `files` replaces the defaults, so `*.server.*` is listed again
            files: [
              "**/*.server.*",
              "src/lib/server/**",
              /\/packages\/db\//,
              /\/packages\/api\/src\/(?!schemas\/|constants\.ts$)/,
              /\/packages\/(lib|cosmo)\/src\/server\//,
            ],
          },
        },
      }),
      viteReact(),
      babel({ presets: [reactCompilerPreset()] }),
      uploadPlugins,
      ogRuntimeFiles(),
    ],
  };
});

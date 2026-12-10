import { expect, test } from "bun:test";
import { join } from "node:path";

const FORBIDDEN = /packages\/api\/src\/(env|services\/redis)\.ts$/;

test("the worker bundle stays clear of @repo/api's env.ts", async () => {
  const result = await Bun.build({
    entrypoints: [join(import.meta.dir, "index.ts")],
    target: "bun",
    metafile: true,
  });
  const inputs = Object.keys(result.metafile?.inputs ?? {});
  expect(inputs.length).toBeGreaterThan(100);
  expect(inputs.filter((path) => FORBIDDEN.test(path))).toEqual([]);
});

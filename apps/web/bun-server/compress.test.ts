import { expect, test } from "bun:test";
import { createGunzip } from "node:zlib";

import { compressResponse } from "./compress";

test("a page's first part arrives whole while the rest is still to come", async () => {
  const first = `<!doctype html>${"<p>row</p>".repeat(500)}<script>start()</script>`;
  const page = new ReadableStream<Uint8Array>({
    // never closed: the rest of the page is still being read
    start: (controller) => controller.enqueue(new TextEncoder().encode(first)),
  });
  const response = compressResponse(
    new Request("http://localhost/", { headers: { "accept-encoding": "gzip, br" } }),
    new Response(page, { headers: { "content-type": "text/html; charset=utf-8" } }),
  );
  expect(response.headers.get("content-encoding")).toBe("gzip");

  const reader = response.body!.getReader();
  const gunzip = createGunzip();
  let html = "";
  gunzip.on("data", (chunk: Buffer) => (html += chunk.toString()));
  while (html.length < first.length) {
    const { value } = await reader.read();
    await new Promise((resolve) => gunzip.write(value, resolve));
  }
  expect(html).toBe(first);
  await reader.cancel();
}, 2000);

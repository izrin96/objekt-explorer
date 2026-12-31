// Makes the 160, 320 and 420 px files that stored thumbnails lack, from each collection's own
// 583 px file. A dry run that prints how many are missing, until `APPLY=1`; the web may ask for the
// small files only while it prints 0. It writes no row, replaces no file and deletes none, so it can
// stop anywhere and run again. `LIMIT=100` stops after 100 collections. The exit code is 1 while any
// file is missing. It runs against the production `.env`: `APPLY=1` uploads to production storage.
//
//   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/backfill-thumbnail-sizes.ts

import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { chunk } from "@repo/lib";
import { THUMBNAIL_WIDTHS, thumbnailFile } from "@repo/lib/thumbnail-sizes";
import { ofetch } from "ofetch";

import { settleAll } from "../lib/array";
import { FOLDER, keyFromUrl, listObjects, mediaStorageConfigured, putWebp } from "../lib/s3";
import { planThumbnailFiles, resizeToWebp } from "../lib/thumbnail-files";

const BATCH_SIZE = 5;

const apply = process.env.APPLY === "1";
const limit = process.env.LIMIT ? Number(process.env.LIMIT) : Number.POSITIVE_INFINITY;

function refuse(reason: string): never {
  console.error(`[thumbnails] ${reason}`);
  process.exit(1);
}

if (!mediaStorageConfigured()) refuse("Missing S3_BUCKET / S3_PUBLIC_URL");
if (!(limit >= 1)) refuse("LIMIT must be a number of collections, 1 or more");

// The rows before the listing: read after it, a thumbnail the image job stored in between would look
// as if its files were missing, and they would be uploaded over the job's own.
const rows = await indexer.select({ url: collections.processedThumbnailImage }).from(collections);
const objects = await listObjects(`${FOLDER}/thumbnail/`);

const { thumbnails, missing, foreign } = planThumbnailFiles({
  urls: rows.map((row) => row.url),
  stored: new Set(objects.map((object) => object.key)),
  keyFromUrl,
});
if (foreign.length > 0) {
  refuse(`${foreign.length} thumbnails are not under S3_PUBLIC_URL, e.g. ${foreign[0]}`);
}
if (thumbnails === 0) refuse("No row names a stored thumbnail: is this the right database?");

const total = missing.reduce((sum, { widths }) => sum + widths.length, 0);
console.log(
  `[thumbnails] ${rows.length} collections, ${thumbnails} stored thumbnails, ${total} small files missing`,
);
for (const width of THUMBNAIL_WIDTHS) {
  const count = missing.filter(({ widths }) => widths.includes(width)).length;
  console.log(`  ${width} px: ${count}`);
}

let made = 0;

async function makeFiles({ url, key, widths }: (typeof missing)[number]) {
  try {
    const source = await ofetch(url, {
      responseType: "arrayBuffer",
      timeout: 30_000,
      retry: 2,
      retryDelay: 1000,
    });
    await settleAll(
      widths.map(async (width) => {
        await putWebp(thumbnailFile(key, width), await resizeToWebp(source, width));
        made += 1;
      }),
    );
  } catch (err) {
    console.error(`[thumbnails] Failed for ${key}:`, err);
  }
}

if (!apply) {
  console.log("[thumbnails] Dry run: nothing uploaded. Run with APPLY=1 to make them");
} else if (total > 0) {
  const batch = missing.slice(0, limit);
  const startedAt = Date.now();
  let done = 0;
  await chunk(batch, BATCH_SIZE, async (part) => {
    await Promise.all(part.map(makeFiles));
    done += part.length;
    if (done % 500 === 0) console.log(`[thumbnails] ${done}/${batch.length} collections`);
  });
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `[thumbnails] Uploaded ${made} files for ${batch.length} collections in ${seconds} s, ${total - made} still missing`,
  );
}

process.exit(made < total ? 1 : 0);

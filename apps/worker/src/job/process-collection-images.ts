import { COLLECTION_MODIFIED_AT_KEY, nextModifiedAt } from "@repo/api/lib/collection-bump";
import { indexer } from "@repo/db/indexer";
import type { Collection } from "@repo/db/indexer/schema";
import { collections } from "@repo/db/indexer/schema";
import { chunk } from "@repo/lib";
import { THUMBNAIL_WIDTHS, thumbnailFile } from "@repo/lib/thumbnail-sizes";
import { and, eq, isNull, ne, or, sql } from "drizzle-orm";
import { ofetch } from "ofetch";

import { settleAll } from "@/lib/array";
import { backImageOnly, imageSyncHash } from "@/lib/image-sync";
import { log } from "@/lib/log";
import { thumbnailKeys } from "@/lib/orphan-cleanup";
import { redis } from "@/lib/redis";
import { deleteObject, FOLDER, keyFromUrl, s3Url, uploadWebp } from "@/lib/s3";
import { resizeToWebp } from "@/lib/thumbnail-files";

const BATCH_SIZE = 5;
const imagesLog = log("images");

const FETCH_OPTS = {
  responseType: "arrayBuffer",
  timeout: 30_000,
  retry: 2,
  retryDelay: 1000,
} as const;

function isWebp(buf: ArrayBuffer) {
  const u8 = new Uint8Array(buf);
  return u8[0] === 0x52 && u8[1] === 0x49 && u8[2] === 0x46 && u8[3] === 0x46;
}

function replaceUrlSize(url: string, size: string) {
  return url.replace(/(4x|3x|2x|thumbnail|original)$/i, size);
}

async function convertToWebp(buf: ArrayBuffer, maxHeight?: number) {
  const buffer = Buffer.from(buf);
  const sourceIsWebp = isWebp(buf);

  if (sourceIsWebp && !maxHeight) {
    imagesLog.debug("Source is already WebP, skipping re-encode");
    return buffer;
  }

  const img = new Bun.Image(buffer);
  const { width, height } = await img.metadata();

  if (maxHeight && height > maxHeight) {
    const newWidth = Math.round(width * (maxHeight / height));
    return await img
      .resize(newWidth || 1, maxHeight)
      .webp({ quality: 80 })
      .toBuffer();
  }

  if (sourceIsWebp) return buffer;

  return await img.webp({ quality: 80 }).toBuffer();
}

type CollectionRow = Pick<
  Collection,
  | "slug"
  | "frontImage"
  | "backImage"
  | "processedFrontImage"
  | "processedThumbnailImage"
  | "processedBackImage"
  | "imageSyncHash"
>;

export async function processCollectionImages() {
  const needsProcessing = await indexer
    .select({
      slug: collections.slug,
      frontImage: collections.frontImage,
      backImage: collections.backImage,
      processedFrontImage: collections.processedFrontImage,
      processedThumbnailImage: collections.processedThumbnailImage,
      processedBackImage: collections.processedBackImage,
      imageSyncHash: collections.imageSyncHash,
    })
    .from(collections)
    .where(
      and(
        or(
          isNull(collections.imageSyncHash),
          isNull(collections.processedFrontImage),
          isNull(collections.processedThumbnailImage),
          and(ne(collections.backImage, ""), isNull(collections.processedBackImage)),
          sql`md5(${collections.frontImage} || '|' || ${collections.backImage}) != ${collections.imageSyncHash}`,
        ),
      ),
    );

  if (needsProcessing.length === 0) return;

  imagesLog.info(`${needsProcessing.length} collections need processing`);

  let processed = 0;
  const total = needsProcessing.length;
  let succeeded = 0;
  let failed = 0;

  await chunk(needsProcessing, BATCH_SIZE, async (batch) => {
    const results = await Promise.all(
      batch.map((c) => (backImageOnly(c) ? processBackOnly(c) : processOne(c))),
    );
    for (const ok of results) {
      if (ok) succeeded++;
      else failed++;
    }
    processed += batch.length;
    imagesLog.debug(`Progress: ${processed}/${total}`);
  });

  if (succeeded > 0) {
    const previous = await redis.get(COLLECTION_MODIFIED_AT_KEY);
    const next = new Date(nextModifiedAt(Date.now(), previous)).toISOString();
    await redis.set(COLLECTION_MODIFIED_AT_KEY, next);
  }

  imagesLog.info(`Done: ${succeeded} succeeded, ${failed} failed`);
}

async function deleteQuietly(keys: string[]) {
  await Promise.all(
    keys.map(async (key) => {
      try {
        await deleteObject(key);
      } catch (err) {
        imagesLog.warn(`Failed to delete ${key}:`, err);
      }
    }),
  );
}

async function processBackOnly(c: CollectionRow) {
  const backKey = `back/${c.slug}-${Date.now()}.webp`;
  let uploaded = false;
  try {
    const buf = await ofetch(replaceUrlSize(c.backImage, "original"), FETCH_OPTS);
    await uploadWebp(backKey, await convertToWebp(buf));
    uploaded = true;
    await indexer
      .update(collections)
      .set({
        processedBackImage: s3Url(backKey),
        imageSyncHash: imageSyncHash(c.frontImage, c.backImage),
      })
      .where(eq(collections.slug, c.slug));
    imagesLog.debug(`Processed back of ${c.slug}`);
    return true;
  } catch (err) {
    imagesLog.error(`Failed for ${c.slug}:`, err);
    if (uploaded) await deleteQuietly([`${FOLDER}/${backKey}`]);
    return false;
  }
}

async function processOne(c: CollectionRow) {
  const uploaded: string[] = [];

  try {
    const slug = c.slug;

    const ts = Date.now();
    const frontKey = `front/${slug}-${ts}.webp`;
    const thumbKey = `thumbnail/${slug}-${ts}.webp`;
    const backKey = c.backImage ? `back/${slug}-${ts}.webp` : undefined;

    const images = await Promise.all([
      ofetch(replaceUrlSize(c.frontImage, "original"), FETCH_OPTS).then((buf) => ({
        key: frontKey,
        buf,
      })),
      ofetch(replaceUrlSize(c.frontImage, "2x"), FETCH_OPTS).then((buf) => ({
        key: thumbKey,
        buf,
      })),
      ...(backKey
        ? [
            ofetch(replaceUrlSize(c.backImage, "original"), FETCH_OPTS).then((buf) => ({
              key: backKey,
              buf,
            })),
          ]
        : []),
    ]);

    const files = await Promise.all([
      ...images.map(async ({ key, buf }) => ({
        key,
        webp: await convertToWebp(buf, key === thumbKey ? 900 : undefined),
      })),
      ...THUMBNAIL_WIDTHS.map(async (width) => ({
        key: thumbnailFile(thumbKey, width),
        webp: await resizeToWebp(images[1].buf, width),
      })),
    ]);

    await settleAll(
      files.map(async ({ key, webp }) => {
        // named before the upload: one that times out may still have been stored
        uploaded.push(`${FOLDER}/${key}`);
        await uploadWebp(key, webp);
      }),
    );

    const hash = imageSyncHash(c.frontImage, c.backImage);

    await indexer
      .update(collections)
      .set({
        processedFrontImage: s3Url(frontKey),
        processedThumbnailImage: s3Url(thumbKey),
        processedBackImage: backKey ? s3Url(backKey) : null,
        imageSyncHash: hash,
      })
      .where(eq(collections.slug, slug));

    const oldThumbKey = c.processedThumbnailImage && keyFromUrl(c.processedThumbnailImage);
    const superseded = [c.processedFrontImage, c.processedBackImage]
      .filter((url) => url !== null)
      .map(keyFromUrl)
      .filter((key) => key !== null)
      .concat(oldThumbKey ? thumbnailKeys(oldThumbKey) : [])
      .filter((key) => !uploaded.includes(key));

    if (superseded.length > 0) {
      await deleteQuietly(superseded);
    }

    imagesLog.debug(`Processed ${slug}`);
    return true;
  } catch (err) {
    imagesLog.error(`Failed for ${c.slug}:`, err);
    await deleteQuietly(uploaded);
    return false;
  }
}

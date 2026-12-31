import {
  DeleteObjectCommand,
  paginateListObjectsV2,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { CACHE_CONTROL } from "@repo/lib/media";

import { MEDIA_PREFIX } from "./media-copy";

const endpoint = process.env.S3_ENDPOINT;
const region = process.env.S3_REGION ?? "auto";
const publicUrl = process.env.S3_PUBLIC_URL ?? endpoint;

const BUCKET = process.env.S3_BUCKET ?? "";
export const FOLDER = "collection-images";

// bun's S3Client has no cacheControl option, so uploads go through the aws sdk
const s3Client = new S3Client({
  region,
  endpoint,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY ?? "",
    secretAccessKey: process.env.S3_SECRET_KEY ?? "",
  },
});

export async function uploadWebp(key: string, buffer: Buffer) {
  await putWebp(`${FOLDER}/${key}`, buffer);
}

export async function putWebp(key: string, buffer: Buffer) {
  await putObject(key, buffer, "image/webp");
}

export async function putObject(key: string, body: Uint8Array, contentType: string) {
  await s3Client.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: CACHE_CONTROL,
    }),
  );
}

export async function deleteObject(key: string) {
  await s3Client.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
}

export async function listObjects(prefix: string) {
  const objects: { key: string; lastModified: number }[] = [];
  const pages = paginateListObjectsV2({ client: s3Client }, { Bucket: BUCKET, Prefix: prefix });
  for await (const page of pages) {
    for (const { Key, LastModified } of page.Contents ?? []) {
      if (Key) objects.push({ key: Key, lastModified: LastModified?.getTime() ?? Number.NaN });
    }
  }
  return objects;
}

export function s3Url(key: string) {
  return `${publicUrl}/${FOLDER}/${key}`;
}

export function objectUrl(key: string) {
  return `${publicUrl}/${key}`;
}

export function keyFromUrl(url: string) {
  const prefix = `${publicUrl}/`;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return key.startsWith(`${FOLDER}/`) ? key : null;
}

export function mediaKeyFromUrl(url: string) {
  const prefix = `${publicUrl}/`;
  if (!url.startsWith(prefix)) return null;
  const key = url.slice(prefix.length);
  return key.startsWith(MEDIA_PREFIX) ? key : null;
}

export function mediaStorageConfigured() {
  return Boolean(process.env.S3_BUCKET && process.env.S3_PUBLIC_URL);
}

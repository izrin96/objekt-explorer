import { MAX_FILE_SIZE } from "@repo/api/constants";
import { acceptedFileMimeTypes } from "@repo/lib/media";

export const MAX_STILL_PICK_SIZE = 25 * 1024 * 1024;
export const MAX_MOVING_PICK_SIZE = 100 * 1024 * 1024;

const ACCEPTED_TYPES = new Set<string>(acceptedFileMimeTypes);

const RAW_PLAYABLE = new Set(["image/gif", "video/mp4", "video/x-m4v", "video/webm"]);

type Picked = Pick<File, "type" | "size">;

export type BannerPlan =
  | { kind: "still" }
  | { kind: "moving"; rawFallback: boolean }
  | { kind: "refuse"; reason: "type" }
  | { kind: "refuse"; reason: "size"; limit: number };

function isMoving(type: string) {
  return type === "image/gif" || type.startsWith("video/");
}

export function bannerPlan(file: Picked): BannerPlan {
  if (!ACCEPTED_TYPES.has(file.type)) return { kind: "refuse", reason: "type" };
  if (isMoving(file.type)) {
    if (file.size > MAX_MOVING_PICK_SIZE) {
      return { kind: "refuse", reason: "size", limit: MAX_MOVING_PICK_SIZE };
    }
    return { kind: "moving", rawFallback: RAW_PLAYABLE.has(file.type) };
  }
  if (file.size > MAX_STILL_PICK_SIZE) {
    return { kind: "refuse", reason: "size", limit: MAX_STILL_PICK_SIZE };
  }
  return { kind: "still" };
}

export function uploadCheck(file: Picked): boolean {
  return file.size <= MAX_FILE_SIZE;
}

export function hasTransparency(rgba: Uint8ClampedArray) {
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i] !== 255) return true;
  }
  return false;
}

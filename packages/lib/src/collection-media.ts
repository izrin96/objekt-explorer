import { slugifyObjekt } from "./index";

const DAY = 86_400_000;
const REPLACE_AFTER_MS = 7 * DAY;
const MAX_URL_LENGTH = 1024;
const MAX_COPY_LENGTH = 255;
const COLOUR = /^#[0-9a-f]{6}$/;

const ALLOWED_HOSTS = new Set(["imagedelivery.net", "resources.cosmo.fans"]);

export type MediaRecord = {
  frontMedia: string | null;
  bandImageUrl: string | null;
  hasVoice: boolean;
  backImage: string | null;
  accentColor: string | null;
  textColor: string | null;
};

export type StoredMedia = MediaRecord & { observedAt: number; confirmedAt: number };

export type ObservedCollection = {
  collectionId: string;
  frontMedia: string | null;
  bandImageUrl: string | null;
  hasVoice: boolean;
  backImage: string | null;
  accentColor: string | null;
  textColor: string | null;
};

export type MediaRow = {
  frontMedia: string | null;
  bandImageUrl: string | null;
  hasAudio: boolean;
  backImage: string;
  accentColor: string;
  textColor: string;
  sourceTextColor: string | null;
};

export type MediaCopies = { frontMediaCopy: string | null };

export type MediaWrite = Partial<
  Pick<MediaRow, "frontMedia" | "hasAudio" | "backImage" | "accentColor" | "textColor">
>;

const URL_FIELDS = ["frontMedia", "bandImageUrl", "backImage"] as const;

export function acceptMediaUrl(url: string) {
  if (url.length === 0 || url.length > MAX_URL_LENGTH) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password || parsed.port) return false;
  return ALLOWED_HOSTS.has(parsed.hostname);
}

export function acceptCopyUrl(url: string, copyPrefix: string) {
  return url.length <= MAX_COPY_LENGTH && url.startsWith(copyPrefix);
}

const VIDEO_EXTS = new Set(["mp4", "webm"]);
const AUDIO_EXTS = new Set(["m4a", "mp3", "ogg"]);

export function mediaKind(url: string | null) {
  if (!url) return null;
  let path: string;
  try {
    path = new URL(url).pathname;
  } catch {
    return null;
  }
  const ext = path.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() ?? "";
  if (VIDEO_EXTS.has(ext)) return "video" as const;
  if (AUDIO_EXTS.has(ext)) return "audio" as const;
  return null;
}

function cleanUrl(value: string | null) {
  return value && acceptMediaUrl(value) ? value : null;
}

function cleanColour(value: string | null) {
  const lower = value?.toLowerCase() ?? "";
  return COLOUR.test(lower) ? lower : null;
}

export function rejectedHosts(collections: readonly ObservedCollection[]) {
  const hosts = new Set<string>();
  for (const c of collections) {
    for (const field of URL_FIELDS) {
      const value = c[field];
      if (!value || acceptMediaUrl(value)) continue;
      try {
        hosts.add(new URL(value).hostname);
      } catch {
        hosts.add("invalid");
      }
    }
  }
  return [...hosts];
}

export function observe(collections: readonly ObservedCollection[]) {
  const records = new Map<string, MediaRecord>();
  for (const c of collections) {
    const next: MediaRecord = {
      frontMedia: cleanUrl(c.frontMedia),
      bandImageUrl: cleanUrl(c.bandImageUrl),
      hasVoice: c.hasVoice,
      backImage: cleanUrl(c.backImage),
      accentColor: cleanColour(c.accentColor),
      textColor: cleanColour(c.textColor),
    };
    if (!hasValue(next)) continue;
    const slug = slugifyObjekt(c.collectionId);
    const seen = records.get(slug);
    records.set(
      slug,
      seen
        ? {
            frontMedia: seen.frontMedia ?? next.frontMedia,
            bandImageUrl: seen.bandImageUrl ?? next.bandImageUrl,
            hasVoice: seen.hasVoice || next.hasVoice,
            backImage: seen.backImage ?? next.backImage,
            accentColor: seen.accentColor ?? next.accentColor,
            textColor: seen.textColor ?? next.textColor,
          }
        : next,
    );
  }
  return records;
}

function hasValue(r: MediaRecord) {
  return (
    r.hasVoice ||
    r.frontMedia !== null ||
    r.bandImageUrl !== null ||
    r.backImage !== null ||
    r.accentColor !== null ||
    r.textColor !== null
  );
}

const STRING_FIELDS = [
  "frontMedia",
  "bandImageUrl",
  "backImage",
  "accentColor",
  "textColor",
] as const;

export function mergeRecord(stored: StoredMedia | null, observed: MediaRecord, now: number) {
  const base: StoredMedia = stored ?? {
    frontMedia: null,
    bandImageUrl: null,
    hasVoice: false,
    backImage: null,
    accentColor: null,
    textColor: null,
    observedAt: now,
    confirmedAt: now,
  };
  const next: StoredMedia = { ...base };
  const stale = now - base.confirmedAt > REPLACE_AFTER_MS;
  let valuesChanged = false;
  let confirms = false;
  let disagrees = false;
  let reportedAny = false;

  for (const field of STRING_FIELDS) {
    const seen = observed[field];
    if (seen === null || seen === "") continue;
    reportedAny = true;
    const held = base[field];
    if (held === null || held === "") {
      next[field] = seen;
      valuesChanged = confirms = true;
    } else if (held === seen) {
      confirms = true;
    } else if (stale) {
      next[field] = seen;
      valuesChanged = confirms = true;
    } else disagrees = true;
  }
  if (observed.hasVoice) {
    reportedAny = true;
    if (base.hasVoice) confirms = true;
    else {
      next.hasVoice = true;
      valuesChanged = confirms = true;
    }
  }

  if (confirms && reportedAny && !disagrees) next.confirmedAt = now;
  if (valuesChanged) next.observedAt = now;
  return { record: next, valuesChanged };
}

export function planMediaWrite(
  row: MediaRow,
  record: MediaRecord & MediaCopies,
  budget: number,
  copyPrefix: string,
) {
  const set: MediaWrite = {};
  let backImageBudget = budget;

  const copy = record.frontMediaCopy;
  if (copy && acceptCopyUrl(copy, copyPrefix) && copy !== row.frontMedia) set.frontMedia = copy;
  if (record.hasVoice && !row.hasAudio) set.hasAudio = true;
  if (
    row.backImage === "" &&
    record.backImage &&
    acceptMediaUrl(record.backImage) &&
    backImageBudget > 0
  ) {
    set.backImage = record.backImage;
    backImageBudget -= 1;
  }
  const accent = cleanColour(record.accentColor);
  if (row.accentColor === "" && accent) set.accentColor = accent;
  const text = cleanColour(record.textColor);
  // many rows store capitals (`#FFFFFF`) and Cosmo sends lowercase: only a real change is written
  if (row.sourceTextColor === null && text && text !== row.textColor?.toLowerCase()) {
    set.textColor = text;
  }

  return { set, backImageBudget };
}

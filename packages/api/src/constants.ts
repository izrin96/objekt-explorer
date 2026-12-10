export const SITE_NAME = "Objekt Tracker";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const OBJEKT_PREVIEW_SIZE = 5;

/** Keeps multi-row statements under the 65535 bind parameter cap. */
export const TOKEN_CHUNK_SIZE = 5000;

export const PICKER_SORTS = ["default", "collectionNo"] as const;
export type PickerSort = (typeof PICKER_SORTS)[number];

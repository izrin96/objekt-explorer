import { parseHexColor } from "@repo/api/schemas/admin";

type Listed = {
  slug: string;
  member: string;
  collectionNo: string;
  textColor: string;
  backgroundColor: string;
};

type Override = {
  textColor: string | null;
  backgroundColor: string | null;
  textPinned?: boolean;
  backgroundPinned?: boolean;
  source: { textColor: string; backgroundColor: string } | null;
  cosmo?: { textColor: string | null; backgroundColor: string | null };
  textMatchesSiblings?: { member: string }[] | null;
};

export type ColorState = {
  current: string;
  source: string;
  overridden: boolean;
  pinned: boolean;
  cosmo: string | null;
  resetTo: string;
  pinByDefault: boolean;
  siblings: string[] | null;
};
export type RowColors = { text: ColorState; background: ColorState };

export function matchesSearch(collection: Listed, search: string) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const member = collection.member.toLowerCase();
  const number = collection.collectionNo.toLowerCase();
  const slug = collection.slug.toLowerCase();
  return words.every(
    (word) => member.includes(word) || number.includes(word) || slug.includes(word),
  );
}

function colorState(
  listed: string,
  override: string | null,
  source: string | undefined,
  pinned: boolean,
  cosmo: string | null,
  siblings: string[] | null = null,
): ColorState {
  const current = (override ?? listed).toLowerCase();
  if (override === null) {
    return {
      current,
      source: current,
      overridden: false,
      pinned: false,
      cosmo: null,
      resetTo: current,
      pinByDefault: cosmo !== null,
      siblings: null,
    };
  }
  const kept = (source ?? listed).toLowerCase();
  return {
    current,
    source: kept,
    overridden: true,
    pinned,
    cosmo: cosmo !== null && cosmo !== kept ? cosmo : null,
    resetTo: cosmo ?? kept,
    pinByDefault: pinned,
    siblings,
  };
}

export function rowColors(collection: Listed, override: Override | undefined): RowColors {
  return {
    text: colorState(
      collection.textColor,
      override?.textColor ?? null,
      override?.source?.textColor,
      override?.textPinned ?? false,
      override?.cosmo?.textColor ?? null,
      override?.textMatchesSiblings?.map((sibling) => sibling.member) ?? null,
    ),
    background: colorState(
      collection.backgroundColor,
      override?.backgroundColor ?? null,
      override?.source?.backgroundColor,
      override?.backgroundPinned ?? false,
      override
        ? (override.cosmo?.backgroundColor ?? null)
        : collection.backgroundColor.toLowerCase(),
    ),
  };
}

export function colorChange(
  colors: RowColors,
  fields: { text: string; background: string; textPinned: boolean; backgroundPinned: boolean },
) {
  const text = parseHexColor(fields.text);
  const background = parseHexColor(fields.background);
  if (text === null || background === null) return null;
  const change = (state: ColorState, value: string) => {
    if (value === state.current) return undefined;
    if (state.overridden && value === state.resetTo) return null;
    return value;
  };
  const pin = (state: ColorState, colour: string | null | undefined, pinned: boolean) => {
    if (typeof colour === "string") return pinned;
    if (colour === undefined && state.overridden && pinned !== state.pinned) return pinned;
    return undefined;
  };
  const textColor = change(colors.text, text);
  const backgroundColor = change(colors.background, background);
  const textPinned = pin(colors.text, textColor, fields.textPinned);
  const backgroundPinned = pin(colors.background, backgroundColor, fields.backgroundPinned);
  return {
    ...(textColor !== undefined ? { textColor } : {}),
    ...(backgroundColor !== undefined ? { backgroundColor } : {}),
    ...(textPinned !== undefined ? { textPinned } : {}),
    ...(backgroundPinned !== undefined ? { backgroundPinned } : {}),
  };
}

export function provenBySiblings(
  override: Pick<Override, "backgroundColor" | "textMatchesSiblings">,
) {
  return override.backgroundColor === null && (override.textMatchesSiblings?.length ?? 0) > 0;
}

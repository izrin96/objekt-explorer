export type ColourRow = {
  textColor: string;
  backgroundColor: string;
  sourceTextColor: string | null;
  sourceBackgroundColor: string | null;
  textColorPinned: boolean | null;
  backgroundColorPinned: boolean | null;
};

export type ColourSet = Partial<ColourRow>;

export type OverrideColours = {
  textColor: string | null;
  backgroundColor: string | null;
  textPinned: boolean;
  backgroundPinned: boolean;
};

export type ColourInput = {
  textColor?: string | null;
  backgroundColor?: string | null;
  textPinned?: boolean;
  backgroundPinned?: boolean;
};

export type ColourKind = "text" | "background";

const FIELDS = [
  {
    kind: "text",
    colour: "textColor",
    source: "sourceTextColor",
    pin: "textColorPinned",
    input: "textPinned",
  },
  {
    kind: "background",
    colour: "backgroundColor",
    source: "sourceBackgroundColor",
    pin: "backgroundColorPinned",
    input: "backgroundPinned",
  },
] as const;

export function isStaffColour(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/.test(value);
}

export function normaliseColour(value: string | null | undefined): string | null {
  const colour = value?.trim().toLowerCase();
  return colour && isStaffColour(colour) ? colour : null;
}

export function overridesOf(row: ColourRow): OverrideColours {
  return {
    textColor: row.sourceTextColor === null ? null : row.textColor,
    backgroundColor: row.sourceBackgroundColor === null ? null : row.backgroundColor,
    textPinned: row.sourceTextColor !== null && row.textColorPinned === true,
    backgroundPinned: row.sourceBackgroundColor !== null && row.backgroundColorPinned === true,
  };
}

export function cosmoColours(row: ColourRow, recordedText: string | null | undefined) {
  return {
    textColor: normaliseColour(recordedText),
    backgroundColor: normaliseColour(row.sourceBackgroundColor ?? row.backgroundColor),
  };
}

type Target = { textColor?: string | null; backgroundColor?: string | null };

function setOf(row: ColourRow, target: Target, resetTo: Target = {}): ColourSet {
  const set: ColourSet = {};
  for (const { colour, source, pin } of FIELDS) {
    const value = target[colour];
    if (value === undefined) continue;
    if (value === null) {
      const kept = row[source];
      if (kept === null) continue;
      const to = resetTo[colour] ?? kept;
      if (row[colour] !== to) set[colour] = to;
      set[source] = null;
      if (row[pin] !== null) set[pin] = null;
    } else {
      if (row[colour] !== value) set[colour] = value;
      if (row[source] === null) set[source] = row[colour];
    }
  }
  return set;
}

function plan(row: ColourRow, set: ColourSet) {
  const merged = { ...row, ...set };
  return {
    set,
    before: overridesOf(row),
    after: overridesOf(merged),
    shown: { textColor: merged.textColor, backgroundColor: merged.backgroundColor },
  };
}

export function planColourWrite(row: ColourRow, input: ColourInput, recordedText?: string | null) {
  const set = setOf(row, input, { textColor: normaliseColour(recordedText) });
  const merged = { ...row, ...set };
  for (const { source, pin, input: key } of FIELDS) {
    const wanted = input[key];
    if (merged[source] === null) {
      if (merged[pin] !== null) set[pin] = null;
    } else if (wanted !== undefined && (merged[pin] === true) !== wanted) {
      set[pin] = wanted;
    }
  }
  return plan(row, set);
}

export function planCosmoResolve(row: ColourRow, recordedText: string | null | undefined) {
  const cosmo = cosmoColours(row, recordedText);
  const set: ColourSet = {};
  for (const { colour, source, pin } of FIELDS) {
    if (row[source] === null || row[pin] === true) continue;
    const to = cosmo[colour];
    if (to === null || normaliseColour(row[colour]) !== to) continue;
    if (row[colour] !== to) set[colour] = to;
    set[source] = null;
    if (row[pin] !== null) set[pin] = null;
  }
  return Object.keys(set).length === 0 ? null : plan(row, set);
}

export function differsFromCosmo(row: ColourRow, recordedText: string | null | undefined) {
  const cosmo = cosmoColours(row, recordedText);
  const differs = (
    colour: "textColor" | "backgroundColor",
    source: keyof ColourRow,
    pin: keyof ColourRow,
  ) =>
    row[source] !== null &&
    row[pin] !== true &&
    cosmo[colour] !== null &&
    normaliseColour(row[colour]) !== cosmo[colour];
  return {
    text: differs("textColor", "sourceTextColor", "textColorPinned"),
    background: differs("backgroundColor", "sourceBackgroundColor", "backgroundColorPinned"),
  };
}

export type CollectionNumber = { artist: string; season: string; collectionNo: string };

export function numberKey(row: CollectionNumber) {
  return `${row.artist}\u0000${row.season}\u0000${row.collectionNo.toLowerCase()}`;
}

export function groupKey(row: CollectionNumber, kind: ColourKind, staff: string, cosmo: string) {
  return `${numberKey(row)}\u0000${kind}\u0000${normaliseColour(staff) ?? staff}\u0000${normaliseColour(cosmo) ?? cosmo}`;
}

export type SiblingMember = {
  slug: string;
  textColor: string;
  overridden: boolean;
  recordedText: string | null;
};

export function agreedText(members: Pick<SiblingMember, "slug" | "recordedText">[]) {
  const read = members.flatMap((member) => {
    const colour = normaliseColour(member.recordedText);
    return colour === null ? [] : [{ slug: member.slug, colour }];
  });
  const [first] = read;
  if (!first || read.some((member) => member.colour !== first.colour)) return null;
  return { colour: first.colour, read: read.map((member) => member.slug) };
}

export function suggestSiblings(members: SiblingMember[]) {
  const agreed = agreedText(members);
  if (!agreed) return null;
  const { colour, read } = agreed;
  const unread = members.filter(
    (member) =>
      normaliseColour(member.recordedText) === null &&
      !member.overridden &&
      normaliseColour(member.textColor) !== colour,
  );
  if (unread.length === 0) return null;
  return { colour, read, unread: unread.map((member) => member.slug) };
}

export function planReplay(
  row: ColourRow,
  after: Pick<OverrideColours, "textColor" | "backgroundColor">,
): ColourSet | null {
  const set = setOf(row, after);
  return Object.keys(set).length === 0 ? null : set;
}

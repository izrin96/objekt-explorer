import { validArtists } from "@repo/cosmo/types/common";
import { getCollectionEdition } from "@repo/lib/collection-edition";
import {
  canBeReprint,
  OBJEKT_VERSIONS,
  type ObjektVersion,
  seasonHasReprints,
} from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import * as z from "zod";

import { indexedObjektSchema } from "./common/objekt";
import { numberCursorDescription, queryCursor } from "./common/query";
import { tradeRatioSchema } from "./trade-ratio";

export const RULE_MAX_PER_LIST = 20;
const PRIO_MAX = 6;

/** The classes whose collection numbers have editions (`getCollectionEdition`). */
export const RULE_EDITION_CLASSES = ["First", "Special", "Motion"] as const;
export const RULE_EDITIONS = [1, 2, 3] as const;

/** Whether a rule can pick editions: idntt numbers its collections with none (`getCollectionEdition`). */
export const ruleHasEditions = (artist: string, cls: string | null) =>
  artist.toLowerCase() !== "idntt" && RULE_EDITION_CLASSES.some((edition) => edition === cls);

const memberList = z.array(z.string().min(1).max(40)).max(40);

/** null is Any; absent is Any on a new rule, and the stored one on an update */
const versionInput = z.enum(OBJEKT_VERSIONS).nullable().optional();

const collectionRuleSchema = z.object({
  kind: z.literal("collection"),
  artist: z.string().min(1).max(40),
  season: z.string().min(1).max(40),
  /** as the indexer stores it, with its suffix: `366Z` */
  collectionNo: z.string().min(1).max(10),
  prio: memberList.max(PRIO_MAX).default([]),
  skipOwned: z.boolean().default(true),
  version: versionInput,
});

const setRuleSchema = z.object({
  kind: z.literal("set"),
  artist: z.string().min(1).max(40),
  /** null is any season */
  season: z.string().min(1).max(40).nullable(),
  /** null is any class */
  class: z.string().min(1).max(40).nullable(),
  /** empty is any edition */
  editions: z.array(z.number().int().min(1).max(3)).max(3).default([]),
  /** empty is any member */
  members: memberList.default([]),
  skipOwned: z.boolean().default(true),
  version: versionInput,
});

export const listRuleInputSchema = z.discriminatedUnion("kind", [
  collectionRuleSchema,
  setRuleSchema,
]);
export type ListRuleInput = z.infer<typeof listRuleInputSchema>;

/** A saved rule's definition, as `list_rule` holds it. */
export type ListRuleDef = {
  kind: "collection" | "set";
  artist: string;
  season: string | null;
  collectionNo: string | null;
  class: string | null;
  editions: number[];
  members: string[];
  prio: string[];
  skipOwned: boolean;
  /** null is Any */
  version: ObjektVersion | null;
};

/**
 * The columns of `list_rule` an input writes; the other kind's fields are cleared.
 * `stored` is the version of the rule being updated.
 */
export function ruleDef(input: ListRuleInput, stored: ObjektVersion | null = null): ListRuleDef {
  const asked = input.version === undefined ? stored : input.version;
  const version = seasonHasReprints(input.artist, input.season) ? asked : null;
  if (input.kind === "collection") {
    return {
      kind: "collection",
      artist: input.artist,
      season: input.season,
      collectionNo: input.collectionNo,
      class: null,
      editions: [],
      members: [],
      prio: [...new Set(input.prio)],
      skipOwned: input.skipOwned,
      version,
    };
  }
  return {
    kind: "set",
    artist: input.artist,
    season: input.season,
    collectionNo: null,
    class: input.class,
    editions: ruleHasEditions(input.artist, input.class)
      ? [...new Set(input.editions)].toSorted((a, b) => a - b)
      : [],
    members: [...new Set(input.members)],
    prio: [],
    skipOwned: input.skipOwned,
    version,
  };
}

export type RuleCollection = Pick<
  ValidObjekt,
  "slug" | "artist" | "season" | "collectionNo" | "class" | "member" | "onOffline"
>;

/** Whether a rule describes a collection; owned or not, prio aside. Physical cards never match. */
export function ruleCovers(rule: ListRuleDef, c: RuleCollection) {
  if (c.onOffline !== "online" || c.artist !== rule.artist) return false;
  if (rule.season !== null && c.season !== rule.season) return false;
  if (rule.kind === "collection") return c.collectionNo === rule.collectionNo;
  if (rule.class !== null && c.class !== rule.class) return false;
  if (rule.members.length > 0 && !rule.members.includes(c.member)) return false;
  if (rule.editions.length === 0) return true;
  const edition = getCollectionEdition(c);
  return edition !== null && rule.editions.includes(edition);
}

/** One collection a rule wants, and in which version; null is Any. */
export type RuleWant = { slug: string; version: ObjektVersion | null };

/** An Original rule asks Any of a collection that can't be a reprint: only its original exists. */
export const wantedVersion = (version: ObjektVersion | null, c: RuleCollection) =>
  version === "original" && !canBeReprint(c) ? null : version;

export type RuleExpansion = {
  /** what the rule wants now, in the order given */
  wants: RuleWant[];
  covers: number;
  owned: number;
  canMatch: number;
};

/**
 * What a rule wants: every collection it covers, less the held ones while
 * Skip ones I own is on. A slug is counted once however many copies it has.
 */
export function expandRule(
  rule: ListRuleDef,
  collections: readonly RuleCollection[],
  heldSlugs: ReadonlySet<string>,
): RuleExpansion {
  const covered = new Map(
    collections
      .filter((c) => ruleCovers(rule, c))
      .map((c) => [c.slug, { slug: c.slug, version: wantedVersion(rule.version, c) }]),
  );
  const all = [...covered.values()];
  const owned = all.filter(({ slug }) => heldSlugs.has(slug)).length;
  const wants = rule.skipOwned ? all.filter(({ slug }) => !heldSlugs.has(slug)) : all;
  return { wants, covers: all.length, owned, canMatch: wants.length };
}

/** Why a rule can't be saved, or null. */
export function ruleProblem(rule: ListRuleDef, expansion: RuleExpansion) {
  if (expansion.covers === 0) return "no_collections" as const;
  if (rule.skipOwned && expansion.canMatch === 0) return "nothing_to_match" as const;
  return null;
}

const CLASS_SHORT: Record<string, string> = {
  First: "FCO",
  Double: "DCO",
  Special: "SCO",
  Premier: "PCO",
  Motion: "MCO",
  Unit: "UCO",
  Welcome: "WCO",
  Zero: "ZCO",
};

const ORDINAL = ["", "1st", "2nd", "3rd"];

const bareNo = (collectionNo: string) => collectionNo.replace(/[A-Z]$/, "");

/** The traders' short name of a collection: `CC366` for Cream02 366. */
export function collectionCode(artist: string, season: string, collectionNo: string) {
  if (artist === "idntt") return `${season} ${bareNo(collectionNo)}`;
  const count = Number(season.slice(-2));
  const code = season.charAt(0).repeat(Number.isFinite(count) && count > 0 ? count : 1);
  return `${code}${bareNo(collectionNo)}`;
}

/** The parts a rule is named by; the web words `members: []` and a null season in its locale. */
export function ruleParts(rule: ListRuleDef) {
  const artist = artistName(rule.artist);
  if (rule.kind === "collection") {
    return {
      artist,
      title: collectionCode(rule.artist, rule.season ?? "", rule.collectionNo ?? ""),
      season: rule.season,
      members: [] as string[],
      prio: rule.prio,
    };
  }
  const cls = rule.class ?? "";
  const editions = rule.editions.map((e) => ORDINAL[e] ?? String(e)).join("/");
  return {
    artist,
    title: [rule.season, CLASS_SHORT[cls] ?? cls, editions].filter(Boolean).join(" "),
    season: rule.season,
    members: rule.members,
    prio: rule.prio,
  };
}

const VERSION_NAME: Record<ObjektVersion, string> = { original: "Original", reprint: "RS" };

const artistName = (artist: string) =>
  validArtists.find((a) => a.toLowerCase() === artist) ?? artist;

/** The strip's label: `tripleS · CC366 · any member`, `tripleS · Cream02 · FCO · 3rd · any member`. */
export function ruleLabel(
  rule: ListRuleDef,
  words: {
    anyMember: string;
    anySeason: string;
    anyClass: string;
    /** The artist as the site writes it ("ARTMS"); ruleLine's text keeps `artistName`. */
    artistTitle?: (artist: string) => string | undefined;
  } = {
    anyMember: "any member",
    anySeason: "any season",
    anyClass: "any class",
  },
) {
  const parts = ruleParts(rule);
  const who = parts.members.length > 0 ? parts.members.join(", ") : words.anyMember;
  const artist = words.artistTitle?.(rule.artist) ?? parts.artist;
  const version = rule.version === null ? "" : VERSION_NAME[rule.version];
  if (rule.kind === "collection") {
    return [artist, parts.title, who, version].filter(Boolean).join(" · ");
  }
  const cls = rule.class === null ? words.anyClass : (CLASS_SHORT[rule.class] ?? rule.class);
  const editions = rule.editions.map((e) => ORDINAL[e] ?? String(e)).join("/");
  return [artist, rule.season ?? words.anySeason, cls, editions, who, version]
    .filter(Boolean)
    .join(" · ");
}

/** One line for share text, export and the Discord format: `any CC366 (prio Lynn)`. */
export function ruleLine(rule: ListRuleDef) {
  const parts = ruleParts(rule);
  const title =
    rule.kind === "set" && rule.class === null
      ? [parts.artist, parts.title].filter(Boolean).join(" ")
      : rule.kind === "set" && rule.season === null
        ? `${parts.title}, any season`
        : parts.title;
  const who = parts.members.length > 0 ? parts.members.join(", ") : "any";
  const version = rule.version === null ? "" : ` (${VERSION_NAME[rule.version]})`;
  const head = `${who} ${title}${version}`;
  return parts.prio.length > 0 ? `${head} (prio ${parts.prio.join(", ")})` : head;
}

const slug = z.string().min(1).max(32).meta({ description: "The list's slug, as in its URL" });
// coerced: `/api/v1` reads it from the path as a string
const ruleId = z.coerce
  .number<number>()
  .int()
  .positive()
  .meta({ description: "The rule's id, from `/lists/{slug}/rules`" });

export const previewRuleInputSchema = z.object({ rule: listRuleInputSchema });
export const listRulesInputSchema = z.object({ slug });
export const addRuleInputSchema = z.object({
  slug,
  rule: listRuleInputSchema,
  ratio: tradeRatioSchema.nullish(),
});
/** `ratio` omitted keeps the stored one, as a tab from before ratios sends it; null clears it. */
export const updateRuleInputSchema = z.object({
  slug,
  ruleId,
  rule: listRuleInputSchema,
  ratio: tradeRatioSchema.nullable().optional(),
});
export const ruleIdInputSchema = z.object({ slug, ruleId });
/** No `cursor` is the first page, as a tab from before paging sends it. */
export const ruleObjektsInputSchema = ruleIdInputSchema.extend({
  cursor: queryCursor.meta({ description: numberCursorDescription }),
});

export const ruleDefSchema = z.object({
  kind: z.enum(["collection", "set"]),
  artist: z.string(),
  season: z.string().nullable(),
  collectionNo: z.string().nullable(),
  class: z.string().nullable(),
  editions: z.array(z.number().int()),
  members: z.array(z.string()),
  prio: z.array(z.string()),
  skipOwned: z.boolean(),
  version: z.enum(OBJEKT_VERSIONS).nullable(),
}) satisfies z.ZodType<ListRuleDef>;

const ruleCountFields = {
  covers: z.number().int(),
  owned: z.number().int(),
  canMatch: z.number().int(),
};

export const listRulesOutputSchema = z.array(
  ruleDefSchema.extend({
    id: z.number().int(),
    ratio: z.number().int().nullable(),
    ...ruleCountFields,
    range: z.object({ from: z.string(), to: z.string(), count: z.number().int() }).nullable(),
    samples: z.array(indexedObjektSchema).meta({
      description: "Up to three collections the rule wants now, front first, to picture it",
    }),
  }),
);

export const ruleObjektsOutputSchema = z.object({
  ...ruleCountFields,
  /** whether each collection gets a heading, decided over the whole rule */
  headed: z.boolean(),
  /** where the next page starts; absent on the last. A group may go on into the next page. */
  nextCursor: z.number().int().optional(),
  /** this page's collections; a group's `canMatch` counts the whole group */
  groups: z.array(
    z.object({
      season: z.string(),
      collectionNo: z.string(),
      canMatch: z.number().int(),
      objekts: z.array(indexedObjektSchema.extend({ held: z.boolean(), wanted: z.boolean() })),
    }),
  ),
});

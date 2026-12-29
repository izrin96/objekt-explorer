# Proposal

## Why

Reprints are now marked with RS, and to collectors an original and a reprint are different objekts. A want list can't say which one its owner is after. mia, who hunts the original JiWoo 107Z, gets matches, alerts and offers for reprints, and must open each one to find out.

## What Changes

- **A version on a want.** An entry of a want list is Any, Original or RS. Any is the default, so today's lists do not change. Only collections that can be reprinted have the choice.
- **Set version** on a tile's menu and on the select bar, on the list page and in the post composer: Any, Original, RS, or both with a count each. Setting many at once skips the ones that can't be reprints and says how many.
- **Tiles** show a label only when the version isn't Any. A collection wanted in both versions has two tiles.
- **Add to list** lets the owner choose the version when adding to a want list. It starts at Any.
- **Matching is strict.** Wherever a want meets a have or a sale, an exact want matches only its version, and Any matches both: For you, Can swap, Browse, near matches, person pages, profiles, Market, the offer builder and its checks. Nothing hints at the other version.
- **A copy too new to be marked** matches Any only, for about 25 minutes.
- **Alerts** for an exact want wait until such a copy is marked, then go out once.
- **A received objekt** lowers only a want it fits: the exact version first, then Any.
- **Discord format, CSV and import** carry the version of want lists.

Routes: `/list/$slug`, `/@$nickname/list/$slug`, `/@$nickname`, `/trade` and all its pages, `/messages/$id`, `/market`, and the bell.

## Non-goals

- A version on a rule. Rules go on wanting Any.
- The version in list Compare, in Market floors and price history, and as a filter on `/activity`.
- A Version filter on want lists.
- The version column, the versions of sale lists, and the words for text and files. `original-and-reprint-price` owns them.
- A changelog entry, until the owner announces RS.

## Capabilities

### New Capabilities

- `web-want-versions`: the version of a want, how it is set and shown, and the one rule every match follows.

### Modified Capabilities

- `web-lists`: one tile per collection and version, and Set count per tile.
- `web-notifications`: an alert waits for the mark, and a list alerts once per version.
- `web-trade-browse`: want tiles of a post and of the composer.
- `web-verified-trades`: which want a received objekt lowers.
- `web-reprints`: a want of RS shows the mark.
- `api-openapi`: the version of a want list's entry.

## Impact

- **Needs `original-and-reprint-price` live first**: `list_entries.version`, `canBeReprint`, a partial index on it, and the version in text and files. This change then has no migration.
- `packages/lib/src/reprint.ts`: the rule that says whether a want and a copy fit.
- `packages/api`: `lib/trade-rank.ts`, `lib/trade-viewer.ts`, `lib/trade-feed.ts`, `lib/want-count.ts`, `services/trade/`, `services/offer/`, `services/list/`, `services/market/`. Six cache keys go up. `list.setVersion` is new, and some inputs and outputs gain optional fields.
- `apps/worker`: `job/want-alerts/` and `lib/want-alert-match.ts`.
- `apps/web`: `features/list/`, `features/trade/`, `features/offers/`, `features/profile/`, `features/market/`, and new strings in en, ko and ja.
- **Three releases**: matching, then alerts, then the choice itself. Nobody can make an exact want before everything respects it.
- The matching reads are hot. Each is timed on production, read-only, before its release.

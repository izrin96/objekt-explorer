# Proposal

## Why

Edit post shows an enabled Save before anything is edited, so Save looks like it does something when it stores nothing. Separately, a rule's label in the UI reads "artms · any season · any class · any member" while the rest of the site writes "ARTMS".

## What Changes

- On Edit post, Save is disabled while the post has nothing to store. Touching the name or the description enables it, even if the old text is typed back. The kind, the options, the lists and Open to other offers enable it only while they differ from the stored post, so putting one back disables it again. A side started for the post enables it; objekts, rules, ratios and side settings added to a list the post already has save at once and do not.
- The rule label the UI shows (Rules strip, rule tiles, composer rules, confirm dialogs, rule preview) writes the artist by its display name ("ARTMS"). The text of share, Discord and CSV lines (`ruleLine`) is not touched.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: new requirement "Edit post Save".

## Non-goals

- The rule label's wording in `web-lists` is unchanged: its quoted labels name tripleS, which already matches.
- Discord format output, the CSV export and the changelog stay English and byte-identical.

## Impact

`apps/web/src/features/trade/composer/{link,page}.ts(x)`, `apps/web/src/features/list/rules/words.ts` and its call sites, `packages/api/src/schemas/list-rule.ts`. No API behaviour or message change.

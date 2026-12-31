# Proposal

## Why

An objekt added to a want list by hand can ask for the Original or the RS (reprint) of it. A rule can't: it always wants either. So "every Binary01 First, Original only" or "every RS of this season" can't be said, except by adding each objekt by hand, which then doesn't follow new collections or what the owner holds.

In the local copy of the data, from before the reprint sale, 312 of 617 rules take in collections that can be a reprint.

## What Changes

- The rule dialog gets a Version choice: Any (as today), Original or RS. It shows only when the rule's artist and season have reprints.
- An **Original** rule wants the original of every objekt it describes, also of those that were never reprinted.
- An **RS** rule wants only the objekts that have a reprint, and takes in new ones as they appear.
- **Skip ones I own** goes by the version: an RS rule skips an objekt only when the owner holds its RS.
- On one list, an objekt added by hand decides over a rule with a version. Of two rules, Any is the wider and wins; Original and RS together want both.
- The rule's tile says RS or Original on the list page, on Trade and in the composer. Share text, the CSV and the Discord format say it too.
- Copies of a list and Turn into objekts keep the version.
- Changing a rule's version tells nobody again about a match they were told of.

Rules that exist stay Any and match what they matched.

It covers `/list/$slug`, a profile's list page, the post composer, `/trade` and `/trade/for-you`. The rules in `/api/v1` answers gain a `version` field, which breaks nothing.

## Non-goals

- Both versions with their own counts on one rule. Two rules say it, or Any.
- A message to anyone about what was already listed when a version changes. Set version sends none either.
- The dialog's count leaving out what the list already wants by hand.
- Importing rules from a file. Import reads objekts only, as today.
- A version filter on want lists, or versions in Compare.
- Asking in an offer for "any copy, but RS".
- A changelog entry: RS is not announced yet.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-want-versions`: the version of a rule, what it wants and skips, which want decides on a list, and how the version shows.
- `web-lists`: rules in exports.
- `web-notifications`: alerts after a rule's version changes.

## Impact

- One migration: a nullable column on `list_rule`, 617 rows.
- `packages/api`: rule expansion and its save, list copies, the text of a rule.
- `apps/worker`: the rule refresh, and one condition in the want-alert query that stops scaling once many rules have a version.
- `apps/web`: the rule dialog, the rule tile, three strings in en, ko and ja.
- One release, in the order migration, worker, web.

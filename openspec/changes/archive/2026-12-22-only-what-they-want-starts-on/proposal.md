# Proposal

## Why

Users report two problems with You give's "Only what they want" switch (`design/backlog.md`):

- Turned on, it shows collections from every want list the partner has on Trade. On an open post the builder then marks a pick from another post's want list "Not on their Want", although the filter offered it.
- It starts off on every open, and users ask how to keep it on.

The owner wants it on by default. With today's scope, every sender would meet the mismatch, so the switch first narrows to the post's want list.

## What Changes

The change covers the offer builder at `/trade/@<handle>/offer`, which also hosts counters.

- You give's "Only what they want" starts on each time the picker opens. Turning it off lasts for that opening only. Nothing remembers the choice.
- On an offer on a post with a want list (a Buy post included), the switch keeps to that post's want list. This is the list that the "Not on their Want" mark checks. Today the switch keeps to every want list on Trade unless the post is closed.
- On an open post without a want list, You give's picker shows no matching switch. Every pick there is already marked "Not on their Want" as a warning, so the switch has nothing to keep.
- On an offer on no post (a counter that asks for nothing new) with every post open, the switch starts on and keeps to every want list the partner has on Trade, as it does today when turned on.
- When the switch keeps to a post and the sender holds nothing on it, the empty state names the post: "You hold nothing on the want list of {post}", with Turn off. Elsewhere the empty state keeps "You hold nothing on {name}'s want lists".
- A closed post keeps today's behaviour: the switch is on and locked to the post's want list.
- The label stays "Only what they want".

## Non-goals

- You get's "Only what I want" stays off by default.
- Rule matches stay in. A rule such as "any FCO" is stored as ordinary want-list entries, so the switch still keeps every FCO when the post's want list holds that rule. A switch or grouping for rule matches stays in the backlog.
- No setting remembers the switch, and no account or post setting turns it on or off.
- No dropdown to choose between the post's want list and every want list.
- No API change. `offer.candidates` already takes `matchOnly` with `wantList`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the Offer builder requirement changes the You give switch's default, its scope on an offer on a post, its absence on a post without a want list, and its empty state. Builder for a want-only recipient changes the scenarios that say the switch starts off.

## Impact

- Web only, in `apps/web/src/features/offers/`: `builder/post-choice.ts`, `builder/form.tsx`, `offer-picker.tsx`, `offer-picker-grids.tsx` and `queries.ts`, plus one message in `apps/web/messages/{en,ko,ja}.json`.
- Server load: the near-tag read (`pickerTagsFor`) runs while the switch is on, so it now runs on most You give picker opens.
- Spec order: `post-offer-rules` is live but not archived and edits the same two requirements. Archive it first.

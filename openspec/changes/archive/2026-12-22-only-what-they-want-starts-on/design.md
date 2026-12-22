# Design

## Context

See proposal.md for the motivation and specs/web-trade-offers/spec.md for the behaviour.

The builder (`features/offers/builder/form.tsx`) works out two things from Offer on:

- `offerOnOf(...).gives` names the want list the offer is judged against. It is `{ want, buy }` for a post with a want list or a Buy post, `"none"` for a post without a want list, and `"every"` for no post.
- `giveRule(rules, gives, open)` is the offer rule. It is `{ want }` or `"none"` on a closed post, `"all"` for no post while a partner's post is closed, and `null` when nothing locks the switch.

The form passes the picker three fields that must agree: `PickerRules.wantedOnly`, `wantList` and `closedWants` (`offer-picker.tsx`). All three come from `giveRule`, so an open post sends no want list. `MineGrid` (`offer-picker-grids.tsx`) holds the switch in `useState`, which starts off. It sends `wantList` only while the switch is locked. `myCandidatesOptions` (`queries.ts`) turns `closedWants` into `wantedOnly: true`.

On the server, `mineCandidates` (`packages/api/src/services/offer/picker/mine.ts`) narrows by `giveNarrowing`. With `matchOnly` and a `wantList`, it keeps the collections on both the partner's discoverable want lists and that list. With a `wantList` and no `matchOnly`, it still narrows to the list, so the client must never send `wantList` while the switch is off. No server change is needed.

The form mounts `OfferPicker` only while a side is being picked, so `MineGrid`'s state starts fresh on every opening.

## Goals / Non-Goals

**Goals:**

- One value says what the switch keeps to, and the builder works it out in one pure function.
- The empty state and the builder's line name the post the same way.

**Non-Goals:**

- No change to `giveRule`, `markLevel` or the "Not on their Want" read (`giveWantedOptions`).
- No change to `TheirsGrid` or the near tags (`pickerTagsFor`).

## Decisions

### One union replaces three picker fields

The new value is `GiveMatch`, kept in `builder/post-choice.ts`:

```ts
export type GiveMatch =
	| { keep: "post"; wantList: string; post: string; locked: boolean }
	| { keep: "closed" }
	| { keep: "every" }
	| { keep: "none" };
```

`giveMatch(gives, rule, postName)` maps the two existing values to it:

| `giveRule` | `offerOn.gives` | `GiveMatch` |
| --- | --- | --- |
| `{ want }` | `{ want }` | `post`, `locked: true` |
| `"all"` | `"every"` | `closed`, which is always locked |
| `"none"` | `"none"` | `none`. You give has no Add button, so the picker never opens. |
| `null` | `{ want }` | `post`, `locked: false` |
| `null` | `"none"` | `none` |
| `null` | `"every"` | `every`, which is never locked |

`PickerRules` drops `wantedOnly`, `wantList` and `closedWants` and gains `give: GiveMatch`.

The alternative was to add `postWant` and `hideMatch` beside the three fields. That leaves five fields that have to agree, and an unlocked `closedWants` stays possible. In the union, `closed` is always locked, `every` is never locked, and `none` has no want list.

### The post's name is worked out once

The give line in `form.tsx` names the post as the want list's name on a Buy post, else `postName ?? postSlug`. That expression moves into the form's input to `giveMatch`, and the line reads `GiveMatch.post`. The line and the empty state then cannot name the post in two ways.

### The switch starts on in the component state

`MineGrid` starts its state with `matchOnly: give.keep !== "none"`. The switch's value is derived on every render by `matchOn(give, chosen)`: a locked match (`giveLocked`) forces it on, and `keep: "none"` forces it off, because the picker can open before the partner's posts load, while `give` still reads `every`. When `keep` is `"none"`, `PickerGrid` renders no switch. Turning the switch off changes only that state, which is dropped when the picker closes.

The settings store (`stores/settings.ts`) holds Sort and Hide not transferable across openings. It does not fit, because remembering an "off" would undo the default for good.

### One pure function builds the narrowing input

`matchInput(give, matchOnly)` goes in `builder/post-choice.ts` with the other give rules (`apps/web/docs/offers.md`). Its return type is a union in which the off case carries no `wantList`. It returns the `PickerNarrowing` fields for the switch:

- switch off: `{ matchOnly: false }`, never a `wantList`;
- `post`: `{ matchOnly: true, wantList }`;
- `closed`: `{ matchOnly: true, wantedOnly: true }`;
- `every`: `{ matchOnly: true }`.

`myCandidatesOptions(to, filters, view, fromList, give)` spreads it after `toInput(filters)`. Its `wantList` and `closedWants` parameters go. `MineGrid` is the only caller.

### The empty state names the post

When `keep` is `"post"`, `narrowedEmpty` gets the new message `offer_picker_mine_none_wanted_post({ post })`, "You hold nothing on the want list of {post}". Otherwise it keeps `offer_picker_mine_none_wanted({ name })`. Turn off keeps today's rule: shown unless the switch is locked.

### The Filters badge keeps counting the switch

On phones the Filters button counts the switch while it is on, so it reads "Filters 1" on most openings. The count is unchanged, because it tells the sender why the grid is short. Counting only a switch that differs from its default would hide a narrowing that is in effect.

## Risks / Trade-offs

- [The near-tag read `pickerTagsFor` runs on every page while the switch is on, so it now runs on most You give openings.] → Before deploying, time a You give first page with the switch on and off, read-only on production, for a partner with many want-list entries. This follows the owner's rule for hot reads.
- [A post's want list that is not discoverable, such as one taken off Trade while the builder is open, narrows to nothing.] → The picker shows the post's empty state with Turn off, and the server still judges the offer at Send.
- [With Hide not transferable on and nothing on the want list, `emptyReason` returns "filtered", so the picker says "Nothing matches these filters" without Turn off.] → This is today's behaviour with both switches on. The default makes it more common. It is left as is and noted for a later fix.
- [Found in review and fixed. You give's Add worked before the partner's posts loaded. In that window `offerOnOf` read the offer as on no post, so the picker opened on every want list.] → You give's Add is now disabled until the partner's data loads (`side-column.tsx`), as You get's already was. `matchOn` keeps its `none` rule, because a background refetch can still change `give` while the picker is open.
- [An "any FCO" rule on the post's want list still keeps every FCO.] → This is a non-goal. The backlog item keeps it.
- [Spec text] → The validator keeps the scenario names "Switches start off" and "Setting off", so both now describe the new behaviour under their old names.

## Migration Plan

This change is web only and changes no API input, so open tabs keep working. Deploy the web image. To roll back, revert the commit.

Archive `post-offer-rules` before this change, because both deltas modify "Offer builder" and "Builder for a want-only recipient", and this delta is written on top of that change's text.

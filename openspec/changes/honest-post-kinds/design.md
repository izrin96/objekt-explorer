# Design

## Context

- **Offer page.** `postChoices` (`packages/api/src/services/offer/picker/theirs.ts`) sets `buy` for every want list that leads its own post. The flag means "nothing here to ask for", which is right for all of them; only the words are wrong. The builder already has the post's tags.
- **Alerts.** `swapPair` (`apps/worker/src/job/want-alerts/context.ts`) is true when a list's post has another side it can swap with. It never looks at what that side holds. True means the match waits on the Can swap test.
- **Composer.** `OfferRuleItem` gets the item's state from `page.tsx`, while only `PickedSide` in `preview.tsx` knows whether Wants holds an objekt or a rule.
- **Server.** A closed post with no want list takes no objekts (`wantRuleOf`, `packages/api/src/lib/offer-recipient-rules.ts`). That stays.

Production, 2026-12-29, read-only: 55 want posts are open to swaps only and 41 to swaps or buying. Of the 96, 15 belong to someone with nothing to ask for and 8 to someone with closed posts only. Of the one-sided pairs, 141 have an empty Has and 35 empty Wants, 118 owners in all; 40 more are empty on both sides. The money-only posts are 9 have and 7 sale posts.

## Goals / Non-Goals

**Goals:** each of the three says or does what is true, with no change to stored data, tags, matching or the server's offer rules.

**Non-Goals:** see proposal.md.

## Decisions

### 1. Choose the line by the post's tags, and leave `buy` alone

A small function beside `offerOnOf` in `post-choice.ts` picks the line from the tags: WTB alone keeps today's, WTT alone and WTT with WTB each get their own. `buy` keeps its meaning, since the give rule, the payer's start and the request all read it correctly.

Words, in en; ko and ja follow the tone of the lines beside them:

- WTT: "{post} lists only what {name} wants. To ask for their objekts, change Offer on."
- WTT and WTB: "{post} lists only what {name} wants, and they can also pay. To ask for their objekts, change Offer on."
- Nothing on Trade to ask for, started from a want post that swaps: "{name} has nothing on Trade to ask for. To swap, message them first. You can still offer objekts or a top-up."

A post with no tags in the answer, as from an older server, keeps today's line.

*Alternative:* let the offer ask from the partner's other posts. It breaks one post per offer on the page and the server, and most of these owners (73 of the 96 posts) have an open post the sender can switch to.

### 2. `swapPair` also asks that the other side holds something

One more condition on the paired list `p`: an entry in `list_entries`, or a rule in `list_rule` when it is a want list. Everything after it already works: the match is judged as on a list in no pair, has no label, and links to For you under Any.

- A rule with no entries yet counts as holding something: its owner said what they want.
- Matches already waiting are judged again when either person changes, or by the six-hour pass, so no backfill is needed.

*Alternative:* let the Can swap test pass for an empty side. It would label a one-way match Can swap, which is false.

### 3. One pure function decides the item's state in the composer

A new module beside `offer-rule-item.tsx` takes the kind, whether it also swaps, whether Wants holds something (or is not read yet), the stored state and the viewer's change. It returns whether the item shows as open, whether Remove shows or is disabled, and what to send. `page.tsx` reads Wants with the same query options as the preview, so nothing is fetched twice, and the preview only draws the result.

Whether a removal applies is derived, not written back: when Wants fills up again in the same visit, it applies again, and the preview shows it before they post.

*Alternatives:*
- Refuse the save on the server. An older tab would get an error for something it still offers, and `setOpenToOffers` would need the same check, for a state that harms no one.
- Tag and match these posts as sales. It reaches the tags, the viewer index, near matches, the alert SQL and the ranking query, where a small change has made the planner pick a far worse plan before.

### 4. A stored closed post is never opened by the composer

Opening it would invite offers the owner turned off. It keeps today's line and Add, and the line about Wants shows only on an open post.

## Risks / Trade-offs

- [More alerts for 118 owners] → at most one per list a day, as for every list, and the notification settings still turn them off. Read the counts a day after the deploy.
- [Several waiting matches alert together after the deploy] → each list's matches join one alert.
- [`swapPair` reads one or two more index entries per list] → time `loadContext` on production, read-only, before the deploy.
- [A post can still end up closed with no Wants] → accepted, see Non-goals. The post says it takes money only, as today.
- [Someone wants a money-only swap post] → a Sell post says the same thing with the right tag, and the line points there.

## Migration Plan

No migration. The web and the worker deploy in either order. Rolling back either image restores the old behaviour; nothing stored depends on it.

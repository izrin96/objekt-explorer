# Design

## Context

The builder is one page with two sides, each filled through an Add button and a picker in a side sheet. It names the post by its list, shows nothing of what the owner wrote, and says the ratio only under a side. The audit of 2026-12-31 also found three bugs (Decision 6).

The owner settled on 2027-01-01: You get first everywhere; the ratio in words from the sender's view; the post's name and text at the top.

## Goals / Non-Goals

**Goals:** what the post asks is read before anything is picked; the same order of sides everywhere; each thing said once; the same offer as today sent to the server.

**Non-Goals:** the lists in the page; what may be sent or is refused; the order of Have and Want on a post; the post's own name on a sent card.

## Decisions

### 1. The picker sheets stay

Lists of both sides in the page were planned, and dropped by the owner on 2027-01-01.
With them, You get and You give would stand twice on the page: once to pick from and once as picked.
Each side's one add spot opens a picker sheet as before, and the page shows only what is picked.

### 2. You get first

You get comes first in reading order, not only on screen, so Tab and a screen reader follow it: `form.tsx`, `offer-body.tsx`, the collapsed card, `trade-exchange.tsx` and the one-line summary (`offer-summary.tsx`). The trade page's phone tabs open on You get unless You give needs the viewer.

A one-line summary has no labels, so "A ⇄ B" alone would hide the swap. My trades rows and collapsed cards carry the open card's in and out marks in place of ⇄, with "You get" and "You give" as text for a screen reader. Only an offer's two parties ever see it, so both are always true. The line that says which matches were added names You get first too, and names the post by its own name, which the suggestion now returns: naming it once the posts were read changed a line that is read out.

### 3. What stands under Offer on

Offer on, then the ratio, then the post's text on one line. All three speak of the post and not of the picks, so they stay the same while picking and change with Offer on. The ratio shows only where the offer is held to it (`heldToRatio`): a counter is not.

### 4. One sum

The line above Send wins, because it says what to do. The line under You get ("These for 6 of yours. You give 4.") hides while it shows, and returns when the offer is enough. "Any 3 for 1 of yours." under You get goes: the head says the ratio.

With You give empty on a post with no ratio, the page says "You give nothing yet." above Send. Send keeps its label and stays on. It stays until an amount above 0 is typed, counts only the picks under You get that can be sent, and the sum under You get leaves out "You give 0." beside it.

### 5. The post's name and text

The name is `trade_post.name` (60 characters at most). The text is `lists.description` (5,000 at most, plain text) of the lead list, then of the paired want list when it differs, joined by an empty line. This is what the post shows on Trade, normalised with `normalizeUserText` in the same way. The join is the builder's own (`postText`): the Trade feed shows each side's text under that side with its role, so it has no joined text to share.

`PartnerPost` gets `name?` and `text?`, read by the query `postChoices` runs today. No migration.

- **Hidden, blocked, moderated**: a post off Trade is not among the choices at all. `offerCandidates` refuses a blocked pair and a person who can't trade before it reads any post. There is no per-text moderation state in the database: staff act on the person or the post. So the builder can show only what Trade shows the same viewer.
- **Languages**: shown as written, `dir="auto"`, not translated.
- **Links**: plain text, as on the post. A link beside Send would be a gift to a scam.
- **Length**: one line, then More opens it in place. 5,000 characters open to a tall block, which the reader asked for.
- **Older tab or server**: both fields are optional. An old tab ignores them; a new page on an old server shows the list's name and no text.

A sent offer's card still names the list. Showing the post's name there is a possible follow-up.

### 6. The three bugs

- **"Filters 1"**: `sourceActive` in the grid counts the post under Offer on as a filter. It counts only a List the sender chose.
- **Nothing announced**: one `role="status"` that is always in the page, empty at opening, written one second after the last change (`live-text.ts`), and silent while a read the page opened with is under way: the partner's posts, the sender's own copies, what the post wants, and a purchase's prices. A read that is off or failed for good does not count as under way (`stillReading`).
- **Focus after a refusal**: `Button loading` sets `disabled`, which drops focus to the body. `useSendOffer` puts it back on Send when it can be pressed again and focus is still on the body.

### 7. What the swap costs the person who receives an offer

On their own post Have stands first, and today You give, which is their Have, stands first on the card. After the swap the card opens with what they get, so the sides are crossed against their post. Someone who accepts by position could read it the wrong way.

What helps before Accept: the labels and counts on both sides; a small mark on each label, in for You get and out for You give; the line "Your post: these for 6 of theirs."; today's question before Accept when they get nothing back or give far more than they get, which stays as it is; and the changelog. An ordinary Accept still asks nothing, so the labels carry most of the weight. Owner's decision, so not reopened here. Turned down: showing the recipient the old order, since the same card would read differently for its two readers.

### 8. Words

Discord format, CSV and the changelog stay English.

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Under Offer on, 1 for T | Give at least {get} for each 1 you get | 받는 것 1개당 {get}개 이상 주는 조건입니다 | 受け取る1点につき、{get}点以上を渡す条件です |
| Under Offer on, G for T | Give at least {get} for any {give} you get | 받는 것 {give}개당 {get}개 이상 주는 조건입니다 | 受け取る{give}点につき、{get}点以上を渡す条件です |
| On the post (`ratio_post`, now on screen) | Any {give} for {get} of yours (unchanged) | 아무거나 {give}개당 회원님 것 {get}개 | どれでも{give}点につき、そちらの{get}点 |
| Above Send, nothing given | You give nothing yet. | 아직 주는 것이 없습니다. | まだ渡すものがありません。 |
| Read out | You get {get}, you give {give}. | 받는 것 {get}개, 주는 것 {give}개입니다. | 受け取る{get}点、渡す{give}点です。 |
| You give's picker, emptied by "Only what they want" | Show all my objekts | 내 오브젝트 모두 보기 | 自分のObjektをすべて表示 |
| The post's text | More / Less | 더보기 / 접기 | もっと見る / 閉じる |

What a ratio reads, badge and words on the post, then under Offer on:

| Post | On the post | In the builder |
| --- | --- | --- |
| any 1 for 2 | 1:2 Any 1 for 2 of yours | Give at least 2 for each 1 you get |
| any 2 for 1 | 2:1 Any 2 for 1 of yours | Give at least 1 for any 2 you get |
| any 1 for 1 | 1:1 Any 1 for 1 of yours | Give at least 1 for each 1 you get |

"Turn off" stays for "Only what I want" and for Hide not transferable. In You give the switch starts on, so its button says what the sender gets and not which switch it was.

Texts that go: `offer_builder_description` (also in `offer-pending.tsx`), `offer_ask_any`, `offer_rule_one_post`.

### 9. One spot a side

- **The spot.** The dashed box of an empty side becomes the button; with picks, a plus tile like the post composer's stands before the loose picks. Set cards keep their full row above it. Two elements, so whatever sends focus to the Add button today looks the side's spot up at that moment, and the picker is told where focus goes when it closes.
- **A side that can't be used** keeps today's sentence and loses the box. It has no spot, so when its last pick is removed focus goes to the side's heading and is not lost.
- **You pay.** You get now comes before You give, so on a phone a purchase would show You pay after both. It stands between them there, directly after what is bought. From `md` the sides stand side by side and it follows them; from `lg` it is in the column.
- **Receive at** says where the objekts go and not which ones, so it stands with Sending as.
- **The count.** "of 200" matters to almost nobody, so it shows from 180. `sideCount` in `format.ts` decides, tested. An empty side reads 0.

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Under You give's box | Leave it empty to buy with money alone. | today's text without its first sentence | the same |
| Under You get's box | Leave it empty to sell or give. | the same | the same |

`offer_side_empty` goes.

### 10. Tests

`live-text.ts` (what is read out after a change) is a pure module with its own test. `ask-text` and the post's joined text have their cases in tests. Tests that name the order of the sides change; `post-choice`, `post-items`, `matches`, `money`, `give-chips`, `fix-text`, `set-picks`, `quantity`, `copy-groups`, `refusal`, `counter-request`, `fix-request` and `draft`, and in `packages/api` `offer-ask` and the picker tests, pass unchanged.

## Risks / Trade-offs

- [Regular users read the card the wrong way after the swap] → Decision 7, and the changelog on the day.
- [Words beside the badge make Trade rows wrap in Korean or Japanese] → shorter strings, and a check at 390 px in three languages.

## Migration Plan

No migration, no new setting, no worker deploy.

1. Merge the branch and deploy the web once. The API and the web ship together; both new fields are optional.
2. Rollback: deploy the previous web. Nothing stored changes, and offers sent meanwhile are ordinary offers.

## After the deploy

- On production, signed in and only looking: one post with a ratio and one without, with name, text, ratio line and the order of the sides.
- With VoiceOver on, one pick in the builder is read once.

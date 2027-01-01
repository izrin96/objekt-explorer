# Tasks

"Checks pass" means `bun run check`; the `web` build runs once, at the end. Each numbered task is one commit.

## 1. Messages and the trade page

- [x] 1.1 The conversation opens at its end (`features/chat/thread/thread.tsx`). Reproduce the fault first and find its cause, then fix that. Verify: 10 reloads each of two conversations at 390 and 1280 px end at 0 px from the end; scrolling up still stops the following, and an unread "New" line above the view still opens there. Checks pass.
  Done: cause was scroll anchoring moving scrollTop down as day labels arrive at hydration; before, a cold load ended 108 px (14582) and 100 px (605) from the end at 390, 169 px (605) at 1280; after, 10 cold loads each at 390 end at 0 px and at 1280 at 1 px (sub-pixel), scrolling up holds, and a New line above the view, loaded or on older pages, opens there.
- [x] 1.2 Your turn once the partner has sent everything (`next-step.ts`, `next-step-text.ts`). Tests: suggested first and the partner sent all, sent part, sent none; the partner suggested and sent; one side gives. Checks pass.
  Done: one body kind, theySentAll, read from the legs; tests cover suggested first with all, part and none sent, partner suggested and sent, and one side giving; T-7331 reads the new sentence in en, ko and ja at 320, 390 and 1280, dark and light.
- [x] 1.3 A side with money alone shows the amount where the count stands, in its heading and its phone tab (`trade-exchange.tsx`), and the top-up line says who pays. Look at every place the two strings show: the offer card, the builder, past and completed offers. Checks pass.
  Done: T-4698 and T-4699 show the amount in the heading and the phone tab; the reworded line read on an open offer, a withdrawn offer, the builder, a running trade and a completed one (money added to T-6573 in the copy, then removed), in en, ko and ja from 320 px. web-trade-offers quoted the old words, so the change has a delta for it.
- [x] 1.4 The status chip has no fill (`next-step-banner.tsx`). Verify: 4.5:1 or more for every tone in both themes, measured. Checks pass.
  Done: measured the chip against what is behind it: light 4.65 success, 5.18 destructive, 17.89 neutral, 4.87 warning, 5.57 progress; dark 6.42 or more. Looked at T-7064 and T-6573 at 320, 390 and 1280, dark and light.

## 2. For you and the filters

- [x] 2.1 For you with no result under filters (`browse-empty.tsx`). Checks pass.
  Done: For you filtered to Lynn, Cream02, 362Z says its matches don't fit, and Show all posts opens /trade with the same filters; seen at 320, 390 and 1280, dark and light, in en, ko and ja, with a focus ring from the keyboard.
- [x] 2.2 `SingleSelect` stays inside the screen, its text cut at the end (`single-select.tsx`). Verify at 320 px in three languages, and every other use of it unchanged. Checks pass.
  Done: at 320 px with ARTMS WTT and Jinsoul Want picked, the trigger ends at its row's edge in en, ko and ja with the arrows still showing; a long Offer on name is cut inside the builder; Post type reads as before. No SingleSelect sits in a sideways-scrolling row.
- [x] 2.3 A closed post whose Want holds nothing the viewer has shows its "Takes only" line in the text colour on For you (`post-block.tsx`, `post-side.tsx`). Checks pass.
  Done: on For you the line under "Want · none you have" is in the text colour, the ones under a matched Want strip stay muted; seen at 320, 390 and 1280, dark and light, en, ko, ja.
- [x] 2.4 `ResetButton` is `outline` in both states. Checks pass.
  Done: outline with and without a filter, on Trade, Objekts and the phone filter sheet, dark and light, focus ring from the keyboard.

## 3. The composer

- [x] 3.1 The leave dialog's words and its Leave button, for a new post, an edit, and each mix of followed and own sides (`composer/page.tsx`). The offer builder's Discard stays. Checks pass.
  Done: opened the dialog for nothing of its own, follow only, draft, draft with a follow, and Edit post; Leave is the plain primary button. A post with no side at all (a name typed, nothing added) used to say it stays in Your posts; it now says nothing is saved. offer_discard_confirm stays with the offer builder.
- [x] 3.2 The line for a post that holds nothing, from a tested pure function. Checks pass.
  Done: line shown on Buy and Swap with empty sides at 390, not with one Has objekt, a rule alone, an objekt on Want, or no side yet; both lines together; Post stays enabled; 320/390/1280, dark/light, en/ko/ja.
- [x] 3.3 On a phone, notices stand above the composer's bar. `toast.tsx` is vendored and stays as it is. Checks pass.
  Done: at 320/390 the toast ends at 668 or 748 of 844 and the bar starts at 727-747 with the status line and 775 without; 1280 and other pages keep the default place; composer only; scroll padding raised to 44 for the taller status line.

## 4. Close

- [x] 4.1 Update `apps/web/docs/{trade,offers,chat}.md` where a fix leaves a trap, or state that none changed.
  Done: chat.md gained the thread-position trap; trade.md and offers.md need none.

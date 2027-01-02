# Chat

## Chat deals

`features/offers/deal-text.ts` words and tones every deal state, for the Inbox row and My trades (`mineChipText`), and `features/chat/deal-text.ts` adds the thread's deal strip. Below `md` the strip reads `phoneWords` where set, so whose turn it is fits a phone. An offer's last 24 hours add the time left to the row, and on a phone's strip it replaces the words, from a `now` that callers pass as null until hydrated, since the server's clock would not match the browser's; My trades passes its answer's own `now`, the same on both. `stepChipText` (`features/offers/next-step-text.ts`) stays free of network imports; its caller passes `leftLabel` and `shortDate` in.

## Chat draft

`stores/chat-draft.ts` holds each conversation's unsent body, reply and handed-over card, in memory only. A failed send restores its text in the send mutation's `onError`, since the per-call one is lost when the thread unmounts. Every retry carries the same `clientId`, so the server posts the message once; editing the text or changing the reply starts a new one.

Only Trade attaches a post card (`kind: "post"` in `features/chat/attachment.ts`): a row's Message, addressed to the row's lead post or the page's post, and Message about this post, addressed to that post. The first-line suggestion follows `view.match`, the person's whole match even on one post's card.

## Thread position

`features/chat/thread/thread.tsx` keeps a conversation at its end while it grows. Day labels inserted at hydration make the browser's scroll anchoring fire `onScroll` away from the end, so only a scroll up (a lower `scrollTop` than the last one) stops the following (`followsEnd` in `thread-view.ts`, tested). For a thread left scrolled up, going to the end records the position, so the one Back restores counts as a scroll up and is kept; a thread left at its end opens at its end. A jump that loaded older pages turns the following off before it scrolls, or their growth pulls the thread back to its end.

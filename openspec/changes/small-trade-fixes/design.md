# Design

## Context

See proposal.md. Read in the code on 2026-12-27, at `83b9ec9c`:

- `offer.create` works out counter, replace or new from whatever offer is open (`createEffect`). `offer.candidates` with `side: "theirs"` already resolves the conversation, and the web keeps that answer for 30 seconds; nothing marks it old after a send (`use-send-offer.ts` does so only for a changed set).
- `fetchMyPosts` sets `listed` from the idle rule alone and returns `tradeBlocked`, which only the link reasons use.
- An objekt sent away leaves its owner's have and sale lists through the worker's drain job, so a sold-out post ends with no entries.
- The chat deal (`readDeals`, `dealOf`) knows counts of objekts, not who goes first. The trade page works that out with `suggestFirstSender` from each party's trade record.

## Goals / Non-Goals

**Goals:** each screen says what the server already does.

**Non-Goals:** new behaviour of offers, trades, Browse or Needs you.

## Decisions

- **`openOffer: { id, conversationId, mine } | null` on the candidates answer,** for the builder's first read only (`forBuilder`). It is one read by conversation, open and not expired. A separate procedure would be a second request for the same page. `invalidateOfferLists`, which runs after each send, answer and offer event, now also marks it old without reading it again, so the next offer page reads it afresh and an open draft is left alone. An offer can still arrive while the page is open: the line can then be missing, and sending does what it does today.
- **A line, not a dialog.** Replacing an offer is usually wanted; 91 in 30 days would each need a second press.
- **`empty` from entries, not from the feed's own check.** `fetchPostEntries` also asks the indexer who owns each copy, which takes seconds on a large list, and Your posts is waited for on the server. An `EXISTS` for each list on the post answers from `list_entries_list_idx`. It misses a post whose copies are all there but can't be traded, which the drain job or the missing-set line covers.
- **`listed` keeps its meaning,** so an open tab with the old web is unharmed. The web works out one state (`hidden`, `empty`, `idle`, `listed`) in `my-posts-summary.ts`, and the badge, counts, reasons and default all read it.
- **`theyFirst: boolean` on the deal, not a new state.** `tradeStep` and `NEEDS_YOU_STATES` stay as they are, and so does `needsYouSql`, their SQL twin. It is `partnerGoesFirst` over `suggestFirstSender`, the two functions the trade page uses, so the two screens can't disagree.
- **Read the parties only when needed.** `readDeals` first finds trades in Your turn where both give and the partner has something unverified. For those alone it reads `readTradeParties`, the worker's reader, which now takes `reputationOf` as its cached source, once for all of them. An Inbox with no such trade reads nothing more.
- **Hints from tags.** `PartnerPost.tags` are on the page already. A pure function gives both hints from the tags and the give rule. Until the partner's posts have loaded, and when they can't be read, both sides read only "Nothing yet.", so no suggestion shows and then goes.
- **`otp-field` from cnippet,** which `components/ui` has no match for. Base UI 1.10, installed, has the part. `length` 2, `inputMode` numeric, `autoComplete` one-time-code, read-only while sending so focus stays, and no `autoSubmit`: a wrong code costs a try.
- **`openOnHover` on the note's own Popover.** A Tooltip would not open on a tap.

### New strings

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_open_mine` | You have an open offer to {name}, {offer}. Sending this one withdraws it. | {name}님에게 보낸 제안 {offer}이(가) 열려 있습니다. 새 제안을 보내면 기존 제안은 철회됩니다. | {name}さんへのオファー {offer} がまだ有効です。これを送ると、そのオファーは取り下げになります。 |
| `offer_open_theirs` | {name} has an open offer to you, {offer}. Sending this one counters it, so you can't accept it any more. | {name}님이 보낸 제안 {offer}이(가) 열려 있습니다. 새 제안을 보내면 역제안이 되어 기존 제안은 더 이상 수락할 수 없습니다. | {name}さんからのオファー {offer} がまだ有効です。これを送ると対案になり、元のオファーは承諾できなくなります。 |
| `offer_side_empty` | Nothing yet. | 아직 없습니다. | まだありません。 |
| `trade_post_empty` | Nothing left | 남은 항목 없음 | 残りなし |
| `trade_post_empty_hint` | Nobody sees this post. Edit it to add objekts. | 이 게시물은 아무에게도 보이지 않습니다. 편집해서 오브젝트를 추가하세요. | この投稿は誰にも表示されていません。編集してObjektを追加してください。 |
| `trade_my_posts_empty` | {count} with nothing left | 남은 항목 없음 {count} | 残りなし {count} |
| `cosmo_session_code_second` | 2-digit code, second digit | 2자리 코드, 두 번째 자리 | 2桁のコード、2桁目 |
| `chat_deal_row_they_first` | They send first | 상대가 먼저 보냄 | 相手が先に送る |

Reused: `chat_deal_view_offer`, `trade_hidden`, `trade_post_copy_link_blocked`, `offer_chip_they_first`, `offer_next_they_first`.

## Risks / Trade-offs

- [The Inbox is read often, and the party read counts all trades of up to one page of people] → it is cached and skipped when no trade needs it; timed on production before the deploy (task 5.3).
- [A trade under Needs you that reads "They send first" looks like a contradiction] → accepted by the owner on 2026-12-27.
- ["send 4" stays on a row that says they send first] → it tells how much is owed next. Dropping it is a one-word change if it reads badly in task 5.2.
- [A hover popover can open while the pointer crosses a grid] → Base UI waits 300 ms.
- [Agent-written ko and ja] → a native reader checks the eight strings.

## Migration Plan

Web only, no migration, any time. Rollback: the old web image; every new field is ignored by it.

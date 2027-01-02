# Chat

Part of `packages/api/AGENTS.md`, which points here.

## Chat: the first message is the start

`chat.start` only opens a conversation row; the first message or offer is the start. `appendMessage` runs `openFirst` under the row lock when `last_message_id` is null, re-running `startVerdict` there. Any path that may append a first message takes `lockStarts` before the conversation row lock (`sendMessage`, `createOffer`, `checkStart`).

Where a first message lands is the caller's `listed` verdict (`firstListed`); a missing `listed` puts the recipient in Requests. `hydrateCards` takes the viewer, so a hide-serial list shows no serial or objekt id to anyone but its owner.

## Chat: requests and the icon's dot

Every `chat_message` event carries the viewer's counts, so a new field on that event is filled in `buildChatMessages` (`services/chat/live.ts`), beside `unread` and `requests`.

## Chat: deals

A new trade step that waits on the viewer joins `NEEDS_YOU_STATES` and its SQL twin `needsYouSql` by hand; change both, and `lib/needs-you-sql.test.ts` locks them. `theyFirst` on a deal changes its words alone: the state stays `yourTurn`, so Needs you still lists the trade and nobody forgets it when the partner never sends. It comes from `suggestFirstSender`, as on the trade page, and only a trade `mayWaitForPartner` picks reads the two parties. `dontSend` goes with it when that partner is banned, and changes words and tone alone too. `unreadCount` and `deal` keep schema defaults, so an event from the previous build still parses. My trades (`fetchMine`) reads the same deals, one for each offer and trade, so a state added or moved here moves rows there too.

## Chat: replies

Every `MessageRow` source (`loadThread`, `appendMessage`'s return, `findSentMessage`) selects `reply_to_id`, or that path's messages lose their quote. Quotes are built at read time, so they follow an unsend.

## Chat cards

The client only asks: `resolveCard` decides what a card may hold. Post cards and their saved matches name collections, never serials.

A reported post is a snapshot in `report.post` with no foreign key, so it outlives an edit, the list, the row and the account. Staff read the live post through `staffPosts`, never `fetchPostCards`, which hides what a block or sanction hides.

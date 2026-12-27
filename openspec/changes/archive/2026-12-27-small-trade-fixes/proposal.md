# Proposal

## Why

Six small faults, four of them from the Trade audit of 2026-12-24 (its counts are from that day):

- **A new offer silently ends the open one** (91 times in 30 days on another post). The page never says an offer is open.
- **"Listed" on posts nobody can see** (73 posts of 56 people, and every post of someone under a trade block). They wait for offers that can't come.
- **Empty-side hints invite a deal the post doesn't take**, such as buying with money alone from someone who only swaps.
- **Chat says "Your turn" when the partner goes first.** The trade page says "they send first" since 2026-12-27; the Inbox row and the strip above a chat still disagree with it.
- **An objekt's note needs a click**, and the Cosmo sign-in code is a plain text field (both asked for by the owner on 2026-12-25).

## What Changes

- The offer page says above Send when an offer is already open, whose it is and what sending does to it, with a link to it.
- Your posts shows "Nothing left" on a post with no objekts and "Hidden" under a trade block, where Bump is off too.
- An empty side reads "Nothing yet." unless the post takes money alone, or pays for objekts.
- The Inbox row reads "They send first · send 4", and the strip "In progress · they send first". The conversation stays under Needs you.
- A note opens on hover with a mouse. A click, a tap and the keyboard work as before.
- The sign-in code gets one box per digit.

No migration. Only the web is deployed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: a line about the open offer; hints on empty sides.
- `web-trade-browse`: what Your posts calls a post nobody can see.
- `web-trade-person-pages`: the owner's empty state tells idle posts from those with nothing left.
- `web-chat`: words for a trade where the partner goes first.
- `web-verified-trades`: chat follows the trade page's words.

The note and the code field change no requirement: "opens from its own button" and "Two-digit code step" stay true.

## Non-goals

- Stopping a new offer from ending the open one, or asking for a second press.
- Letting an offer that isn't a counter give what the partner's open offer asks for, off their Want. The page still blocks it there; Counter works.
- Taking a trade out of Needs you while the partner goes first: it would be forgotten if they never send.
- My trades. It says In progress for every running trade, so it has nothing to correct.
- Hiding, ending or repairing the empty posts, or telling their owners.
- Notes on have and want lists.

## Impact

- **Routes:** `/trade` (Your posts), `/trade/@{handle}`, `/trade/@{handle}/offer`, `/messages`, `/messages/$id`; notes on list, Market and Trade cards; the Cosmo sign-in dialog on `/account/collection-data`.
- **API:** `offer.candidates` gains `openOffer`, `trade.myPosts` gains `empty`, a conversation's deal gains `theyFirst`. All are new fields.
- **Reads:** one small read more for the offer page and for Your posts. The Inbox reads two people's trade record only for a trade that needs it.

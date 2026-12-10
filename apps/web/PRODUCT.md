# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Cosmo collectors: fans who hold Objekts, the digital photocards of Cosmo, a K-pop app by Modhaus. Two jobs weigh the same:

- **Tracking.** Checking their own and other people's collections, progress toward a member or season, ownership history, and what is moving right now.
- **Trading.** Listing what they have and want, finding people to swap with, sending and answering offers, and closing deals in chat.

The audience reads English, Korean and Japanese.

## Product Purpose

objekt.top is a fan-made web explorer and trading place for Cosmo Objekts. Cosmo itself is a mobile app only; objekt.top gives collectors a web home, on desktop and phone, for browsing every indexed collection, looking into any profile, and arranging trades between people. Success is a collector finding what they need to know about a collection, or finding a partner and closing a swap, faster than they could anywhere else.

## Positioning

- **Web, where Cosmo has none.** Cosmo is mobile-only; this is the place to browse, compare and trade from a browser.
- **Trade matching.** Have, want and sale lists are matched between people, and offers, deals and chat sit in one flow.
- **Deeper data.** Its own on-chain index, including offline serials, time travel to a profile's past collection, ownership history and stats.
- **Real-time.** Live activity feed, presence, and instant notifications.

## Operating Context

- Collectors arrive from shared links (a profile, a list, a post), often posted in Discord; lists are mostly opened cold from such links.
- Trade lists can be exported as a Discord-format text block and as CSV.
- Signed-in users connect their Cosmo account for collection data; much of the site is readable signed out.
- Staff moderate reports, collections and trades in a `/mod` area.

## Capabilities and Constraints

- Features: objekt browser and filters, profiles (collection, pins, progress, stats, trades, lists), lists (have, want, sale), Trade (browse, For you, person and post pages, offers, verified trades), chat, market, live activity, notifications, presence.
- Feature behaviour is specified in `openspec/specs/`; lint, tests, `apps/web/AGENTS.md` and `apps/web/docs/` hold the conventions. Owner product decisions that must not be reopened live outside this file.
- Every user-facing string is localized (en, ko, ja), except the Discord format output, the CSV export and the changelog, which stay English in every locale.
- Terminology: Objekt, collection, serial, member, season, have / want / sale list, post, offer, deal. User-facing copy says "Can swap" where code and specs say "Mutual".

## Brand Commitments

- Name: Objekt Tracker, live at objekt.top.
- Fan-made and unaffiliated: it is not run by or affiliated with Modhaus or Cosmo (stated in Terms and privacy). Work must not imply otherwise.
- Existing marks: favicon and app icons in `apps/web/public/`.

## Evidence on Hand

- Real collection art and metadata come from Cosmo and the index; Objekt card images are the content.
- No testimonials, user counts, press or partnerships are recorded. Do not invent them.

## Product Principles

1. The objekts are the content; the interface serves them and stays out of their way.
2. Tracking and trading are equal: neither is a side feature of the other.
3. Data is exact. Identifiers (serials, collection numbers, addresses) are shown precisely and can be compared and copied.
4. Live means live: what the site shows reflects the chain and the people on it now.
5. Works for a collector on a phone as well as at a desk, since this is the web counterpart to a mobile-only app.

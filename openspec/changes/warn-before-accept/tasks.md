# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build). No `git stash`, no write to production.

The checks marked "local copy" use a throwaway database made from the local production copy, with test accounts and rows, dropped afterwards. That needs the owner's yes before group 1 starts.

## 1. API

- [x] 1.1 Move the condition that `services/offer/accept.ts` cancels by into a function in `services/offer/cancel.ts` (design.md, Decision 4) and use it there. Verify on the local copy: an accept cancels the same offers as before, among them one the presser sent, one they received and one between the other person and a third; an offer for a second copy, one for any serial and an expired one stay as they were.
- [x] 1.2 Add `offer.acceptEnds`: input and output in `schemas/offer.ts`, the read in `services/offer/`, the procedure in `routers/offer.ts`. It calls `findOffer` first. Verify on the local copy: before each accept of 1.1 it returns exactly the presser's own offers that the accept then cancels, newest first, and never the third person's; an offer already sent to the presser and offered on is included; someone outside the offer gets NOT_FOUND.
- [x] 1.3 Add the read to `packages/api/docs/offers.md`, under What ended a cancelled offer: it shares Accept's condition, and it leaves out other people's offers on purpose. Verify: the text matches the code.

## 2. Web

- [x] 2.1 Load `better-writing`. Add the five strings to `en.json`, `ko.json` and `ja.json`, and a pure module in `features/offers/` that picks the message and its slots from the list. Verify: its test covers none, one, two, three and five offers, as text in all three languages.
- [x] 2.2 Load `better-ui` and `better-accessibility`. Add the query to `features/offers/queries.ts` and refresh it in `invalidateOfferLists`. Show the line in `offer-body.tsx` above the actions while Accept is shown, with links and `aria-describedby`, and as text in the accept dialog. Verify in the browser at 390 and 1440 px, in en, ko and ja: one, two and five offers; a long name wraps; both dialogs; Cancel or Accept, not a link, has focus when a dialog opens; the sender's card and a card on hold after Decline have no line.
- [x] 2.3 Verify the read's timing in the browser on the local copy: send an offer in another chat and come back, and the line is there; withdraw the other offer from a second account, and the line goes without a reload; make the read fail, and the card is as today and Accept works; slow it down with the thread at its end and scrolled up, and note whether Accept moves.

## 3. Finish

- [x] 3.1 Run `bun run check` and the web build. Verify: both pass. State whether any `AGENTS.md` changed; none is expected, since the trap is in `packages/api/docs/offers.md`.

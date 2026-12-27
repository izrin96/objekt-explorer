# Tasks

Each task ends with lint, typecheck and build passing for `apps/web`.

## 1. The offer card

- [x] 1.1 `card-price.ts`: `noPriceNamed` also returns true when the viewer gets objekts, gives none, the offer holds no money and `post.tags` includes `wtb`. Tests in `card-price.test.ts`: WTB; WTT and WTB; WTT alone; empty tags and no tags; the viewer's own offer; money either way; the viewer also gives; the sale cases unchanged. Verify: tests pass.

## 2. The offer page

- [x] 2.1 `builder/draft.ts`: a pure `sellerNamesNoPrice` over the picks, the top-up, the note and the post's tags. Tests in `draft.test.ts`: each scenario of "No price named before sending", a note of spaces, and no tags. Verify: tests pass.
- [x] 2.2 `builder/form.tsx`: the line above the expiry over Send, named by Send's `aria-describedby`; `offer_rule_buy_post_pays` under You get when the Buy post is tagged WTB, else today's line. Add the two strings in en, ko and ja (design.md, Words). Verify: checks pass, and the structure test finds no unused string.

## 3. Proof

- [x] 3.1 **Needs the owner's OK: a throwaway copy of the local database.** With two test accounts, look at both sides: a Buy post, a Swap post that would also pay, a want post open to swaps only, and a partner whose only post is a Buy post. Open the top-up, write and clear a note, then send, with and without one. Look at 1440 px, 390 px and 360 px, in en, ko and ja, light and dark. Verify: every scenario of the spec, nothing scrolls sideways, and the note field doesn't move while typing. Then drop the copy.
  - Done 2026-12-27. The first look found the line out of sight on a phone while Send was in reach, so it moved next to Send (design.md, decision 2), and the note field moved by 48 px on the first letter at the end of the page on a phone, now fixed. First look: 1440 px en light, 390 px ko dark, 360 px ja light and en dark. Looked at again after both fixes: 390 × 844 en light, 360 × 740 ko light and ja dark, 1440 px en light. The copy is dropped.
- [x] 3.2 Review against the spec and the repo's standards, then the comment pass if the owner asks for it. Verify: findings are fixed or listed in design.md.
  - Done 2026-12-27: no bug found. One `postPays` helper for the WTB check, two clearer names, and the only-Buy-post line written into the spec. The comment pass deleted nothing.
- [x] 3.3 Docs, last. `apps/web/docs/offers.md`: WTB decides both lines, and why any note removes the seller's. State here whether an `AGENTS.md` changed. Verify: `bun run check` and the web build pass.
  - Done 2026-12-27: no `AGENTS.md` changed. `bun run check` passes, and the web build passes with its text in it (a build can end well with none when the CDN fails, so the log was checked too).

## Workflow follow-up

- Done 2026-12-27: web live at `8983480b`. Seen live without sending: the line next to Send on a post that pays, at 1440 px and 390 px, gone with a note and back without; the You get line on a Buy post that pays, and the old one on a swaps-only post. The owner's card needs a real offer and was seen on the throwaway copy only.
- Done 2026-12-27: B4 taken out of `design/backlog.md`.
- A native reader checks the two new ko and ja strings.
- 30 days after the deploy, count on production, read-only, the offers on want posts that buy with no price again (195 against 177 with one, 71 with no note either).

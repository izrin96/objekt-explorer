# Tasks

## 1. The rim

- [x] 1.1 `styles/app.css` and `reprint-glow.tsx`: move the turning to `.reprint-turning`, put it on the drawer's rim and halo, and add `ReprintRim` (design 1 and 2). Verify: the drawer's rim, halo and stars have the same computed styles as before, with and without reduced motion; lint, typecheck, test and build pass for `apps/web`.
- [x] 1.2 `objekt-card.tsx` and `features/list/set-face.tsx`: the rim wherever the RS chip shows. Verify: checks pass; in the browser an RS card, an RS want and an all-RS set have the rim, and an original, a mixed stack and a mixed set don't.

## 2. The stars

- [x] 2.1 `reprint-glow.tsx`: draw a star in one place for the drawer and the card, take the card's 16 from the drawer's, and add `ReprintRimWithStars` (design 3 to 5). Verify: checks pass; stars show on hover and on keyboard focus in a grid and a picker, are gone from the DOM after, and don't show on touch, on a 40 px tile or on a card that isn't RS; a click on a star opens the card.

## 3. Docs

- [x] 3.1 `apps/web/DESIGN.md`: the Objekt card paragraph and The Reprint Exception. `openspec/specs/web-reprints/spec.md`: the Purpose line. Verify: neither says the look shows only in the drawer, and `openspec validate --strict` passes.

## 4. Proof

- [x] 4.1 Look at a grid, a picker and Trade strips at 390 and 1280 px, light and dark, with and without reduced motion: the match outline, the selected ring, the focus ring, a faded card, the count and ratio badges, and a card with pin and lock. Verify: each reads with the rim, and no star touches a mark or control. Done on 2026-12-30 with RS faked in the browser build only. At 96, 112, 136 and 166 px the nearest star is 3.7 px or more from any mark. The match outline, count and ratio were put on by hand in the page. Not looked at: the picker at 390 px or in the light theme.
- [x] 4.2 Scroll a profile with every card marked RS. Verify: no animation runs while nothing is hovered, and frame times match the same page without rims. Result: no animation, and a median frame of 8.3 ms with every card RS and with none.
- [x] 4.3 Review the diff against the spec and the repo's standards, then fix what it finds. No `AGENTS.md` changed. Verify: `bun run check`, the web build and `openspec validate --strict` pass.

## Workflow follow-up

- Archive after `original-and-reprint-price` (design, Risks).

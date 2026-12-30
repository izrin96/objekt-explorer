# Design

## Context

- `ObjektCard` draws the chip when `reprint` is true or `version` is `"reprint"`. The callers already work out stacks (`allReprints`), wants and hidden serials, so the rim follows the same condition and nothing new is decided about what is a reprint.
- `SetFace` draws a set as up to four overlapping 40 px pictures with its own chip on the front one, and does not use `ObjektCard`.
- `reprint-glow.tsx` holds the drawer's rim, halo, sheen, dust and 38 seeded stars. `.reprint-rim` in `app.css` has the turning animation built in.
- In the pickers, the element that takes keyboard focus is the tile around the card, not the card.
- The global reduced-motion rule ends every animation after 0.01 ms. The twinkle has no fill mode, so a star then rests at its own style: full size and full opacity. The faint small start of the twinkle is never left on screen.

Measured widths: 32 to 40 px in strips, 36 to 96 px in dialogs, offers, trays, the 80 px chat card and the 96 px objekt picked on a trade page, 103 px and up in pickers on a desktop, and 112, 136 and 166 px in grids at 390, 768 and 1280 px.

## Goals / Non-Goals

**Goals:** one source for the rim's colours and the star shape, colours and places; no extra listeners, state or DOM on a card that is not RS.

**Non-Goals:** any change in how the drawer renders.

## Decisions

### 1. The turning is a class of its own

`.reprint-rim` keeps the paint and loses the animation, which moves to `.reprint-turning`. The drawer's rim and halo take both, so they look as before. A card's rim rests at -60°, the angle in the approved pictures. The drawer keeps resting at 0° with reduced motion.

### 2. Two pieces in `reprint-glow.tsx`

- `ReprintRim`: the still rim, with no state. `SetFace` uses it on each objekt it draws when the set shows RS, since the chip stands for all of them. A set with both versions gets none, though it holds a reprint: a rim there would contradict the missing chip.
- `ReprintRimWithStars`: the rim plus the stars. `ObjektCard` renders it on the chip's condition, between the pin and lock tab and the chip. The faded veil comes later in the card, so it dims the rim and stars as it dims the chip.

### 3. The stars are mounted by the card's own listeners

`ReprintRimWithStars` listens for the pointer on the picture and its corner controls, and for focus on the nearest focusable element, which is the card in a grid and the tile in a picker. The stars mount on enter, fade in, and unmount 200 ms after leaving. Only a mouse counts, so touch and pen don't, which is more exact than a media query on a laptop with a touch screen. Focus counts only when it matches `:focus-visible`.

*Alternatives:* stars always in the DOM and shown with CSS would put 16 animated drawings on every RS card of a page. State in `ObjektCard` would give every card a hook and handlers, RS or not.

### 4. The drawer's stars, filtered

The 16 are the first of the drawer's 38 that keep clear of the marks at the smallest width with stars, where the marks take the largest share of the card. The two lists can't drift, and the drawer's seeded order is untouched. Sizes are in `cqi`, half the drawer's pixels and at least 3.4, so they scale with the card.

The clear zones, in % of the card: the band from 84 across; the top left 32 by 27, for the chip under the pin and lock tab; the top right from 46 across and 20 down, for two 24 px controls. The bottom corners, where a count or a ratio sits, are kept clear too.

### 5. Stars from 100 px

It falls between the largest thumbnail (96 px) and a grid or picker tile at the usual column counts. Below it, two corner controls would take about half the card's width. The card's width is read when the pointer or focus arrives. A grid with so many columns that its cards are narrower has the rim only, and so has a picker about 300 px wide, on a small phone. A tile in the offer builder can pass 100 px in a window just under 768 px, and then shows stars like a picker tile.

### 6. What sits at the same edge

The match outline, the focus ring and the grid's selected ring are drawn outside the card, and the rim inside. In a picker, a ticked tile has a 2 px ink border on the edge itself, which covers the rim while it is ticked. The chip still says RS.

## Risks / Trade-offs

- **Many RS cards on one page** → the still rim is one static gradient with no animation and no layer of its own. Scrolling is checked with every card on a profile marked.
- **The rim is pale on a light photo** → the chip stays and carries the meaning.
- **The open change `original-and-reprint-price` also modifies "Reprint glow"** → this delta is written on top of its text. Archive that one first, or its older last sentence comes back.

## After the deploy

- Open a profile with real reprints on a phone and a desktop, and a post on Trade with an RS match.

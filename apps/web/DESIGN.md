---
name: Objekt Tracker
description: A collector's binder for Cosmo Objekts, on the web.
colors:
  page: "oklch(0.987 0 0)"
  page-dark: "oklch(0.158 0.004 285.898)"
  sleeve: "oklch(1 0 0)"
  sleeve-dark: "oklch(0.178 0.004 285.886)"
  popover-dark: "oklch(0.19 0.004 285.877)"
  ink: "oklch(0.205 0.006 285.911)"
  ink-dark: "oklch(0.965 0.002 284.795)"
  ink-muted: "oklch(0.5 0.01 285.871)"
  ink-muted-dark: "oklch(0.7 0.008 285.778)"
  binder-black: "oklch(0.225 0.006 285.902)"
  binder-white: "oklch(0.965 0.002 284.795)"
  wash: "oklch(0 0 0 / 4%)"
  wash-dark: "oklch(1 0 0 / 5%)"
  hairline: "oklch(0 0 0 / 8%)"
  hairline-dark: "oklch(1 0 0 / 7%)"
  field-edge: "oklch(0 0 0 / 10%)"
  field-edge-dark: "oklch(1 0 0 / 9%)"
  index-indigo: "oklch(0.585 0.233 277.117)"
  index-indigo-ink: "oklch(0.457 0.24 277.023)"
  index-indigo-ink-dark: "oklch(0.673 0.182 276.935)"
  focus-ring: "oklch(0.56 0.22 276.986)"
  focus-ring-dark: "oklch(0.72 0.16 276.983)"
  have-teal: "oklch(0.5 0.1 182)"
  have-teal-dark: "oklch(0.8 0.12 182)"
  want-amber: "oklch(0.53 0.12 65)"
  want-amber-dark: "oklch(0.84 0.135 78)"
  sale-rose: "oklch(0.52 0.17 355)"
  sale-rose-dark: "oklch(0.78 0.14 352)"
  progress-indigo: "oklch(0.5 0.2 277)"
  progress-indigo-dark: "oklch(0.78 0.14 277)"
  verified-green: "oklch(0.58 0.158 131)"
  verified-green-ink: "oklch(0.52 0.142 131)"
  verified-green-dark: "oklch(0.897 0.196 131)"
  caution-ochre: "oklch(0.58 0.118 85)"
  caution-ochre-ink: "oklch(0.52 0.106 85)"
  caution-yellow-dark: "oklch(0.905 0.177 98.111)"
  torn-red: "oklch(0.58 0.232 17.585)"
  torn-red-ink: "oklch(0.52 0.208 17.585)"
  torn-red-ink-dark: "oklch(0.712 0.18 17.585)"
  event-mint: "oklch(0.58 0.158 131)"
  event-spin: "oklch(0.58 0.232 277.117)"
  event-transfer: "oklch(0.58 0.143 55)"
  card-scrim: "rgb(10 12 16 / 0.82)"
typography:
  display:
    fontFamily: "Instrument Sans Variable, Google Sans Flex Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Instrument Sans Variable, Google Sans Flex Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Google Sans Flex Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
    fontFeature: '"cv02", "cv03", "cv04", "cv05", "cv11"'
  label:
    fontFamily: "Google Sans Flex Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
  identifier:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    fontFeature: '"zero"'
    letterSpacing: "0em"
rounded:
  sm: "0.3rem"
  md: "0.4rem"
  lg: "0.5rem"
  xl: "0.7rem"
  2xl: "0.9rem"
  photocard: "5.4cqi"
spacing:
  hairline-gap: "2px"
  tight: "6px"
  control-x: "11px"
  page-x: "20px"
  page-top: "20px"
  section: "18px"
  page-bottom: "40px"
components:
  button-primary:
    backgroundColor: "{colors.binder-black}"
    textColor: "oklch(0.985 0 0)"
    rounded: "{rounded.lg}"
    padding: "0 11px"
    height: "32px"
  button-primary-dark:
    backgroundColor: "{colors.binder-white}"
    textColor: "oklch(0.18 0.005 285.906)"
    rounded: "{rounded.lg}"
  button-outline:
    backgroundColor: "{colors.sleeve}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 11px"
    height: "32px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "0 11px"
    height: "32px"
  chip-have:
    textColor: "{colors.have-teal}"
    rounded: "{rounded.sm}"
    padding: "0 3px"
    height: "18px"
  chip-want:
    textColor: "{colors.want-amber}"
    rounded: "{rounded.sm}"
    padding: "0 3px"
    height: "18px"
  chip-sale:
    textColor: "{colors.sale-rose}"
    rounded: "{rounded.sm}"
    padding: "0 3px"
    height: "18px"
  card:
    backgroundColor: "{colors.sleeve}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
  input:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "32px"
  nav-link:
    textColor: "{colors.ink-muted}"
    rounded: "7px"
    padding: "6px 10px"
  nav-link-active:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
  objekt-card:
    backgroundColor: "{colors.wash}"
    rounded: "{rounded.photocard}"
---

# Design System: Objekt Tracker

The frontmatter tokens mirror `src/styles/app.css`, whose cnippet token names are the vocabulary in code.

## North Star: "The Binder Page"

A collector keeps photocards in a binder: plain, even sleeves in neat rows, so nothing competes with the cards. The page and its chrome are neutral zinc in both themes, with a near-black (light) or near-white (dark) primary, and the objekt art carries the colour: quiet chrome, loud cards.

Colour off the cards has a job. Depth is flat and tonal: surfaces sit apart by a step of tone and a hairline, and only the sticky top bar blurs.

## Colour roles

- **Binder Black / White**: the primary button and the selected calendar day, the one solid high-contrast fill in the chrome.
- **Ink**: a match. The ring on a matched card, the "14 you want" chips and "You can swap 2", which has the stronger edge.
- **Index Indigo**: focus rings, the current selection, hover washes and text selection.
- **Have Teal, Want Amber, Sale Rose**: the three list types, wherever a list, entry or post shows its kind.
- **Progress Indigo**: a trade that is moving.
- **Verified Green**: success only; Have Teal sits off green so green always means verified.
- **Caution Ochre**: waiting on a decision, late, stuck.
- **Torn Red**: destructive actions; failed, cancelled and expired trades.
- **Event dots** (mint, spin, transfer): solid dots at one lightness per theme so no event outweighs another; transfer is orange so it never reads as a warning.

## Rules

**The Sleeve Rule.** The chrome stays neutral so the cards win: colour in the page is limited to small marks that mean something, with no large colour fields, gradients or tinted panels.

**The One Meaning Rule.** Each signal hue has one meaning: green is verified, teal is have, indigo is focus and selection. A status colour never stands in for a category (an objekt being spun is no error).

**The Ink on Tint Rule.** A chip is ink on a tint with an edge, built with `toneChip` from `lib/tone.ts`. A match chip has the edge and no tint: `MATCH_CHIP` from `features/objekt/thumb-grid.tsx`. The chip on the trade page's status card has the edge alone too, since the card is the tint. Text on a solid fill is white; the `*-foreground` tokens are ink for tints.

**The Identifier Rule.** Mono (JetBrains Mono, slashed zero) is for identifiers: values read character by character to copy or compare (serials, addresses, deal numbers, ids). A collection number (A2 320Z) is part of the objekt's name and stays in the sans with the member. Counts, prices, percentages, ranks and dates stay in the sans with proportional figures.

**The Lined-Up Digits Rule.** `tabular-nums` is for digits that line up or change in place: a table column, stacked rows of stats or times, a timer, a character counter, a live count such as the unread badge. A number alone in a badge, chip, tab, button, heading or sentence stays proportional.

**The Flat Binder Rule.** Separate surfaces by tone and hairline; the only shadow is the 5% finish. Nothing floats, glows or hovers above the page.

## Objekt card

The photocard in its sleeve: art at 1083:1673 with a proportional radius on a Wash placeholder; member, collection number and serial under it in the sans, or on a small tile the serial on its own line in the identifier face; overlays as small Page-coloured chips with a hairline, and text on the art over the Card Scrim. A selected card is marked with Index Indigo. A reprint carries the RS chip at the top start corner, below the pin and lock tab, and a thin still rainbow rim just inside the edge; in a row or a table the chip follows the serial; a want for the original carries the word Original in the chip's place; a sentence or a one-line summary says (Reprint) after the name instead.

**The Reprint Exception.** A reprint's large card in the drawer looks as it does on Cosmo: a thin turning rainbow rim with a soft glow, a faint sheen and fine glowing stars (`features/objekt/reprint-glow.tsx`). Every other card with the RS chip has the rim alone, standing still, and from 100 px wide a few of the stars under a mouse or keyboard focus. It is the one exception to the Flat Binder Rule and to the sparkles and glowing borders under Don'ts. A set of only reprints has the rim on each objekt it draws, under its one chip. It goes on nothing else without the chip, and no other class.

## Don'ts

- **Don't** make it look like a fan-site: no pastel gradients, sparkles, idol-pink fields or cute display fonts.
- **Don't** make it look like a crypto or NFT dashboard: no neon on black, glowing borders, glass panels or trading-terminal chrome.
- **Don't** make it look like a generic SaaS page: no gradient heroes, purple call-to-action buttons or marketing chrome.

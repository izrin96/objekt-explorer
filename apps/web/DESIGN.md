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
  focus-ring: "oklch(0.56 0.22 276.986 / 60%)"
  focus-ring-dark: "oklch(0.72 0.16 276.983 / 60%)"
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
    textColor: "{colors.page}"
    rounded: "{rounded.lg}"
    padding: "0 11px"
    height: "32px"
  button-primary-dark:
    backgroundColor: "{colors.binder-white}"
    textColor: "{colors.page-dark}"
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

## Overview

**Creative North Star: "The Binder Page"**

A collector keeps photocards in a binder: plain, even sleeves in neat rows, so that nothing competes with the cards themselves. Objekt Tracker is that binder on the web. The page and its chrome are neutral zinc in both themes, with a near-black (light) or near-white (dark) primary, and the objekt art carries all the colour. The app has been described as "quiet chrome, loud cards"; The Binder Page is the same idea.

Colour that is not on a card has a job. List types, trade progress and outcomes, and transfer events each own one hue, always shown as ink on a faint tint with a hairline edge, so every chip weighs the same. Indigo marks focus and the current selection and nothing else. The interface is dense and exact like a well-kept collection: identifiers (serials, collection numbers, addresses, deal numbers) are set in a mono face with a slashed zero so they can be read character by character, copied and compared.

Depth is flat and tonal. Surfaces sit apart by a step of tone and a hairline border, never by floating on shadows.

**Key Characteristics:**

- Neutral zinc chrome in both themes; the objekt cards are the only large fields of colour.
- One hue per meaning, as ink on an 8% tint (16% in dark) with a 30% edge (20% in dark).
- Flat, tonal layering: off-white page, white sleeves; near-black page, slightly lighter sleeves.
- Three faces with fixed jobs: Instrument Sans for titles, Google Sans Flex for everything read, JetBrains Mono for identifiers only.
- Dense, compact controls (32px on desktop, 36px on touch) with 44px touch targets.

## Colors

A zinc binder with a small, strict set of signal inks. Every colour is defined in OKLCH in `src/styles/app.css`, and the cnippet token names there are the vocabulary in code.

### Primary

- **Binder Black / Binder White** (`binder-black`, `binder-white`): the primary button and the selected calendar day, near-black in light and near-white in dark. It is the one solid, high-contrast fill in the chrome.

### Secondary

- **Index Indigo** (`index-indigo`, with `index-indigo-ink` for text): focus rings, the current selection, hover washes (a 10 to 15% wash of the same hue) and text selection. It is never decoration.

### Tertiary

- **Have Teal**, **Want Amber**, **Sale Rose** (`have-teal`, `want-amber`, `sale-rose`): the three list types, everywhere a list, entry or post shows its kind.
- **Progress Indigo** (`progress-indigo`): a trade that is moving (your turn, their turn).
- **Verified Green** (`verified-green`, ink `verified-green-ink`): success, and only success. Have Teal sits off green so green always means verified.
- **Caution Ochre** (`caution-ochre`, ink `caution-ochre-ink`; dark uses `caution-yellow-dark`): waiting on a decision, late, stuck.
- **Torn Red** (`torn-red`, ink `torn-red-ink`): destructive actions, failed, cancelled and expired trades.
- **Event dots** (`event-mint`, `event-spin`, `event-transfer`): the three transfer events as solid dots at one lightness per theme, so no event outweighs another. Transfer is orange, not yellow, so it can't be read as a warning.

### Neutral

- **Page** (`page`, `page-dark`): the canvas, off-white (#fbfbfb) in light so white sleeves lift off it.
- **Sleeve** (`sleeve`, `sleeve-dark`): cards, popovers and outline buttons.
- **Ink** and **Muted Ink** (`ink`, `ink-muted`): text and secondary text.
- **Wash** (`wash`): secondary buttons, the active nav pill, the empty photocard behind loading art.
- **Hairline** and **Field Edge** (`hairline`, `field-edge`): every border, and the slightly stronger edge of inputs and outline buttons.
- **Card Scrim** (`card-scrim`): a dark wash under white text placed on card art, dark in both themes.

Season colours (`--season-*` in `app.css`) belong to the objekts' own art and labels, not to the chrome.

### Named Rules

**The Sleeve Rule.** The chrome never competes with the cards. No large colour fields, gradients or tinted panels in the page; colour in the chrome is limited to small marks that mean something.

**The One Meaning Rule.** Each signal hue has one meaning. Don't borrow a status colour for a category (an objekt being spun is not an error), and don't use Index Indigo to decorate.

**The Ink on Tint Rule.** A chip is ink on an 8% tint (16% in dark) with a 30% edge (20% in dark), built with `toneChip` from `lib/tone.ts`. Text on a solid fill is white; the `*-foreground` tokens are ink for tints, not for solid fills.

## Typography

**Display Font:** Instrument Sans Variable (falls back to Google Sans Flex)
**Body Font:** Google Sans Flex Variable (with system-ui)
**Label/Mono Font:** JetBrains Mono Variable, cut to printable ASCII, slashed zero, no ligatures

**Character:** A crisp, slightly condensed grotesque for titles over a friendly, open sans for reading, with a mono face reserved for values a collector copies or compares.

### Hierarchy

- **Display** (600, 1.25rem, tight tracking): page titles in `PageHeader`, balanced wrap.
- **Title** (700, 1rem, tight tracking): the brand in the top bar and section titles.
- **Body** (400, 0.875rem on desktop, 1rem on touch widths, 1.43 line height): all running text, buttons and inputs. The body uses stylistic sets cv02 to cv05 and cv11.
- **Label** (500, 0.75rem): badges, chips, captions and metadata lines, which read as a " · " line.
- **Identifier** (mono 500, 0.75rem, slashed zero): serials, collection numbers, addresses, deal numbers. Word spacing is pulled in by 0.3em so "A2 110Z" reads as one value.
- Inside objekt cards, captions drop to 0.6rem (`text-xxs`) at small card widths and grow with the card's container.

### Named Rules

**The Identifier Rule.** Mono is only for identifiers: values read character by character to copy or compare. Counts, prices, percentages, ranks and dates stay in the sans with proportional figures.

**The Lined-Up Digits Rule.** `tabular-nums` is only for digits that line up or change in place: a table column, stacked rows of stats or times, a timer, a character counter, a live count such as the unread badge. A number alone in a badge, chip, tab, button, heading or sentence stays proportional.

## Layout

Pages sit in one centred container up to 1536px (`max-w-(--breakpoint-2xl)`), which a page can widen to full width with `data-wide`. The page body has 20px side padding, 20px top and 40px bottom, with 18px between sections. The top bar is 52px tall, sticky, on the page colour at 88% with a background blur, and carries the brand, the main nav (from 1024px up), search and the user menu; below 1024px navigation moves to the mobile nav.

Objekt grids are the core of the layout: cards flow in even columns that `useCardColumns` sets from the width, virtualized with `virtua` so long collections stay smooth. In dialogs and sheets, a grid gets a fixed-height body under a filter bar that stays put, with edge fades on the scroll area (`FadeScrollArea`).

Controls are compact on desktop (32px) and larger on touch widths (36px), and every control on a coarse pointer gets a 44px hit area. Spacing uses the theme scale, not arbitrary values. No page scrolls sideways; a deliberate horizontal scroller is marked `data-scroll-x`.

## Elevation & Depth

Flat and tonal. Layers come from tone, not from shadows: an off-white page (#fbfbfb) under white sleeves in light, and a near-black page under slightly lighter sleeves and lighter popovers in dark. Every surface has a hairline border (8% black in light, 7% white in dark). Shadows exist only as a finish: a 5% `shadow-xs` and a 1px inner highlight (black 4% below in light, white 6% above in dark) that make a control feel pressed into the page rather than lifted off it. The one blur is the sticky top bar.

### Shadow Vocabulary

- **Finish** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.05)`): cards, inputs and outline buttons.
- **Edge highlight** (`box-shadow: 0 1px oklch(0 0 0 / 4%)` light, `0 -1px oklch(1 0 0 / 6%)` dark, on a `::before` inset by 1px): the inner edge of cards, inputs and outline buttons.
- **Primary press** (`inset 0 1px rgb(255 255 255 / 16%)` at rest, `inset 0 1px rgb(0 0 0 / 8%)` when pressed): the primary and destructive buttons.

### Named Rules

**The Flat Binder Rule.** Surfaces lie flat in the binder. Separate them by tone and hairline, never by a drop shadow larger than the 5% finish; nothing floats, glows or hovers above the page.

## Shapes

Gently rounded and consistent. The base radius is 0.5rem: buttons and inputs use it, chips and badges use a tighter 0.3rem, and cards use 0.9rem. Photocards are rounded in proportion to their own width (5.4% of the card, through a container unit) and keep the real photocard ratio of 1083:1673, so a card looks the same at every size. Avatars and small count bubbles are full circles. Profile banners are 2.4:1.

## Components

### Buttons

Compact and quiet; only the primary is solid.

- **Shape:** gently rounded (0.5rem), 32px tall on desktop and 36px on touch widths; small 28px and extra-small 24px sizes.
- **Primary:** Binder Black fill with white text in light, Binder White with near-black text in dark, a 5% finish and a 1px inner highlight.
- **Hover / Focus:** hover drops the fill to 90%; focus shows a 2px Index Indigo ring offset by 1px. Disabled is 64% opacity.
- **Outline:** Sleeve fill with a Field Edge border; hover adds half an Index Indigo wash.
- **Ghost:** no fill or border; hover adds the Index Indigo wash.
- **Destructive:** Torn Red fill with white text; destructive-outline keeps the outline button and turns the text red.

### Chips

- **Style:** ink on a tint with an edge (The Ink on Tint Rule), 0.3rem radius, 0.75rem medium text, 18px tall on desktop.
- **State:** each tone has one meaning (have, want, sale, progress, success, warning, destructive). Neutral is no colour at all and keeps its outline.

### Cards / Containers

- **Corner Style:** 0.9rem.
- **Background:** Sleeve.
- **Shadow Strategy:** the finish and edge highlight only (see Elevation & Depth).
- **Border:** Hairline.
- **Internal Padding:** 24px in the header, panel and footer, tightened to 16px where a header or footer meets a panel.

### Inputs / Fields

- **Style:** page fill (8% lighter wash in dark), Field Edge border, 0.5rem radius, 32px tall, finish and edge highlight.
- **Focus:** the border turns Index Indigo and a 3px ring at 24% appears around it.
- **Error / Disabled:** invalid fields take a Torn Red border at 36% (64% when focused); disabled is 64% opacity.

### Navigation

- **Style:** text links in 0.875rem medium Muted Ink with a 7px radius. The active link takes the Wash pill and full Ink; hover turns the text to Ink. The bar is sticky with a hairline below. Below 1024px the links move into the mobile nav.

### Objekt Card

The signature component: the photocard in its sleeve.

- **Art:** the objekt image at 1083:1673 with a proportional radius, on a Wash placeholder while it loads.
- **Caption:** member and collection under the art; serial and collection number in the identifier face.
- **Overlays:** count bubbles and actions sit on the art as small Page-coloured chips with a hairline and the finish shadow; text over the art itself uses the Card Scrim.
- **Selection:** a selected card is marked with Index Indigo, never with a new colour.

## Do's and Don'ts

### Do:

- **Do** keep the page and chrome neutral zinc and let the objekt cards carry the colour.
- **Do** take every signal colour from `lib/tone.ts` and build chips with `toneChip`: ink on an 8% tint (16% dark) with a 30% edge (20% dark).
- **Do** separate surfaces by tone and hairline, with no shadow beyond the 5% finish.
- **Do** set serials, collection numbers, addresses and deal numbers in JetBrains Mono with the slashed zero, and every other number in the sans.
- **Do** use Index Indigo only for focus, selection and hover washes.
- **Do** keep photocards at 1083:1673 with the proportional radius.
- **Do** reuse the cnippet tokens and vendored components before adding anything new.

### Don't:

- **Don't** make it look like a fan-site: no pastel gradients, sparkles, idol-pink fields or cute display fonts.
- **Don't** make it look like a crypto or NFT dashboard: no neon on black, glowing borders, glass panels or trading-terminal chrome.
- **Don't** make it look like a generic SaaS page: no gradient heroes, purple call-to-action buttons or marketing chrome.
- **Don't** float panels on drop shadows or add glows.
- **Don't** give a colour a second meaning: green is verified, teal is have, indigo is focus and selection.
- **Don't** put white text on a tint, or `*-foreground` ink on a solid fill.
- **Don't** use mono for counts, prices or dates, or `tabular-nums` for a lone number.

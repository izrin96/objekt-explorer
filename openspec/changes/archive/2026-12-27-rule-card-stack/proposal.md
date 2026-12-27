# Proposal

## Why

On a Trade post, a want-list rule shows as a grey box with a RULE badge. The badge says nothing to a trader, and the text leads with what the rule leaves open: "tripleS · any season · any class · SoHyun, Xinyu". On posted want lists, 411 of 471 rules print at least one such "any …", and on 143 of the 286 posts that hold rules the box is the whole Want side (local copy of production, 2026-12-19).

## What Changes

- **A stack of cards in place of the box.** Each rule shows up to three of the objekts it wants as a small overlapping stack, as tall as the strip's thumbnails, with its words beside it. The box and the RULE badge go.
- **A name that starts with what is wanted.** "Any SoHyun or Xinyu", "Any Cream02 FCO", "Any CC366". What the rule leaves open is no longer spelled out.
- **A second line with the rest:** the artist, the season and class when members lead the name, how many objekts the rule wants, and its prio members. Trade shows neither the count nor the prio today, although the rule form says prio is "Shown beside the rule".
- **With matches,** the viewer's own objekts lead the stack, the front card carries the match ring, and "9 you have" takes the count's place. Activating the tile still lists them.
- **The composer's preview** shows its rules the same way, since it promises the post as Trade shows it.
- **The matching help** describes the stack instead of a RULE tile.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: how a rule shows on a post and in the composer's preview, its name, the cards in its stack, its counts, and one line of the matching help.

## Non-goals

- Rules on the list page, in the rule form, in "via rule" lines and in the rule sheets keep their full wording ("tripleS · any season · any class · SoHyun, Xinyu"): there the whole definition is the point.
- Discord text, share text and the CSV export keep their rule lines.
- Where rules sit in a strip: on their own line above the thumbnails, as now. "+N", "of N", near matches, ratios, matching and counting do not change.
- Opening a rule the viewer has nothing for. That tile stays plain, as now.
- The seven polish fixes from the same day's design audit, among them HAVE and WANT in capitals.

## Impact

- **Routes:** `/trade`, `/trade/for-you`, `/trade/@handle`, `/trade/@handle/<slug>`, `/trade/new` and Edit post.
- **API:** two added fields on a feed post's rules and one on `GET /api/v1/lists/{slug}/rules`. Nothing is removed or renamed. No migration, and no worker change.
- **Load:** a feed page carries up to three more collections per rule. The feed is a hot read, so it is timed read-only on production before release.
- **Order:** built and archived after `trade-audit-fixes`, which edits the same matching help requirement.

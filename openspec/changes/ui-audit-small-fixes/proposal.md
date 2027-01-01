# Proposal

## Why

Eleven small faults from the UI audit of 2027-01-01 of the Trade screens and Messages. Each hides something a trader needs, or says something that isn't true:

- **A conversation opened by link or reload can stop about 100 px above its end,** which hides Accept and Decline on a phone.
- **Leaving the composer says the post stays,** but the typed name and description are lost, and the button is a red Discard.
- **A post that holds nothing can go on Trade with no warning.** Nobody sees such a post.
- **The trade page says "We suggested you send first"** after the partner has sent everything.
- **A money trade says "You give 0",** and "paid by you" before anything is paid.
- **For you says nobody has a list that fits the filters,** when it looked at the viewer's matches only.
- **Smaller ones:** Compare with runs off a 320 px screen; a post the viewer can't trade for looks like a match; a notice covers Post on a phone; Reset filter is red; a status chip is just under the required contrast in the light theme.

## What Changes

- The conversation opens at its end every time, unless Back returns to a place further up.
- The leave dialog says what stays and what is lost, and its button reads Leave.
- A line by Post says when nothing is on the post yet. It doesn't block.
- Once the partner has sent everything, the trade page says so in place of the suggestion.
- The trade page shows the amount where it said 0, and the top-up line says who pays, not that it was paid.
- For you says it is your matches that don't fit, with Show all posts.
- Compare with is cut short inside the screen, a closed post that wants nothing you have says so in the text colour, notices stand above the composer's bar on a phone, Reset filter is a plain outline button, and the status chip has no fill.

No migration. Only the web is deployed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: the leave dialog's words; a line for a post that holds nothing; For you with no result.
- `web-verified-trades`: what Your turn says once the partner has sent everything.
- `web-trade-offers`: the words of a top-up, and the amount in place of a count of 0 on the trade page.

The others change no requirement.

## Non-goals

- The five larger points of the audit that need a choice first: My trades' Needs you, what a "You can swap" offer fills in, serials on the offer card, the composer's order on a phone, and the trade page's tools on a phone.
- Keeping the name and description on a draft.
- A new look: the redesign is paused.

Routes: `/messages/$id`, `/trade/new`, `/trade/mine/$tradeId`, `/trade/for-you`, `/trade`, and Reset filter on every page with filters.

## Impact

`apps/web` only: `features/{chat,offers,trade,filters}` and the three message files.

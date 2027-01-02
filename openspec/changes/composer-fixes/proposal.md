# Proposal

## Why

The post composer hides what matters and loses work (production, 2027-01-01, unless said otherwise).

- **Objekts go on sale with no price, and nothing says so.** Of 626 Sell posts on Trade, 166 name no price at all and 141 more miss some.
- **On a phone a side's actions are up to five bare icons.** A broken link (stop following) stands beside a link (follow another list), and a phone shows no tooltip.
- **Closing Add objekts drops every tick,** also when a finger only touches the strip above the sheet.
- **Copying a want list made of rules says "Adds 0"** and then adds the rule. 67 of the 204 want lists with rules hold nothing else.
- **"17 no longer yours" has no way to remove them,** while the line under it, about objekts that can't be transferred, has one.
- **Currency looks filled in but is not:** a grey "USD" is an example, and Add objekts stays off with its reason 500 px lower on a phone. 365 of the 491 sale lists made in 30 days are in USD.
- **Add rule sends people to other pages** to add single objekts, away from an unsaved post.
- **Nothing says what "Open to other offers" does,** and a Sell post is told to "make a Sell post".

## What Changes

On `/trade/new`, New post, Edit post and Post again alike:

- Under Selling: "2 have no price." with Set price, which opens the objekts with those ticked.
- A side that holds nothing keeps its buttons with their words. Once it holds something, Edit list, Stop following, Follow a list… and Copy from a list… are in one menu with words; Select gets its word. A heading never reads "Want 0".
- Ticks in Add objekts, with their price and note, stay until they are added, cleared or the composer is left.
- Copy from a list… counts rules, leaves out the parts that are 0, and says when it would add nothing.
- Objekts no longer yours get a Remove, which asks first.
- The currency starts as the one of your newest sale list, else the one in your Settings.
- Add rule says what a rule is and names Add objekts for single ones.
- "Open to other offers" says what it does, and the text for a Sell post fits a Sell post.

## Non-goals

- The order of the page on a phone (Q4 of the audit) and why Post is off: an open question for the owner.
- Refusing a currency code that does not exist, such as "USZ". A handful of lists have one, the list form takes them too, and a filled-in field makes them rarer.
- Requiring a price, or a price on the thumbnails.
- Drafts that hold nothing in Your posts, and Cancel on Edit post reading as undo (C13 and C14 of the audit).
- Copying a list into a new list on `/list`: it shares the rule copy but its dialog stays.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: the composer's sides, Add objekts, side settings, Copy from a list… and "Open to other offers".

## Impact

- `packages/api`: `list.copyIntoPreview` and `list.copyInto` also return how many rules they add.
- `apps/web`: `features/trade/composer/`, `features/trade/actions.ts`, `features/list/remove-untransferable.tsx`, `features/list/rules/rule-dialog.tsx`, messages in en, ko and ja.
- No migration, no worker change. The new count is optional, so a tab and a server of different releases work together.

# Design

## Context

The composer's preview (`preview.tsx`) draws a side in two ways: `UnstartedSide`, with labelled buttons, until its post-only list exists, then `PickedSide`, with icon buttons, even while it is empty. Opening Add objekts makes that list, so a side loses its words before it holds anything. One `Sheet` shows Add objekts, All objekts and the rule form, keyed by a session number, so each opening starts from nothing.

## Goals / Non-Goals

**Goals:** a seller sees a missing price, a phone user reads every action, and no work is lost by closing a sheet.

**Non-Goals:** see proposal.md.

## Decisions

- **No price is a line, not a warning.** Some sellers leave prices out on purpose, so it is muted text with no icon and never stops Post. It counts objekts outside a set: a set's own label already says its price, and Set price does not act on a set's objekts.
- **Set price opens All objekts with those ticked,** instead of the Set price dialog at once: different objekts rarely share one price, and there the viewer can untick some first. `AllObjektsSheet` takes the entry ids to start with; its ticks stay local state.
- **One set of buttons for an empty side.** `UnstartedSide`'s buttons become a component that both an unstarted and an empty picked side draw. `data-add-tile` moves onto its Add objekts button, so every dialog's focus fallback still finds it.
- **The menu is the same at every width.** Two layouts would need two focus rules. It uses `components/ui/menu`, as the thumbnails' and rules' menus do. A dialog opened from it returns focus to the menu's button, since the item is gone by then.
- **Ticks live in the preview, by the side's slug,** as `{ ticked, price }`, beside the sheet state. They are not stored: a draft opened a week later with old ticks would surprise, and a tick is a key of something the profile may no longer hold. Every way of closing keeps them, Cancel included: one rule, and Clear is there for dropping them. Leaving the page does not ask about them.
- **Ticks the side has come to hold are dropped when the sheet opens,** from the entries the grid already reads, so Add's number is true.
- **The rules to add are counted by `rulesNotHeld`,** which the copy itself uses, so the dialog and the result agree. The preview reads the two lists' rules only when both are want lists. The count is optional in the schema.
- **The copy texts are built from parts** ("12 collections", "1 rule") joined as elsewhere, in place of one sentence with four numbers. Counts of 0 are left out.
- **Remove for objekts no longer owned reuses `RemoveUntransferable`,** given its words as properties, and only for `splitLeftOut`'s `unowned` group. `unshownEntries` looks at ownership and transferability alone, never at a set that misses an objekt, so nothing still owned can be in that group.
- **The currency is filled in by what the field shows,** not by an effect: a draft's currency is null until typed, and `null` reads as the newest sale list's, else Settings'. An emptied field stays empty and blocks the side as now. Lists come newest first from `fetchOwnedLists`, a post's own lists included.
- **The rule form takes its description as a property,** given only by the composer.

## Risks / Trade-offs

- [A wrong currency is saved without a look] → it is shown as a real value above Add objekts, Add objekts shows it beside the price, and it can be changed after.
- [Settings are read in the browser, so a link that opens a Sell post could draw USD first and then another] → check `/trade/new?kind=sell` for a hydration error.
- [The ticks keep objekts that were sent away in between] → the server already leaves out and counts what the profile does not hold.
- [Remove on a followed list changes the list] → the side already says changes go both ways, and the confirmation says they leave the list.
- [Korean and Japanese texts] → written by an agent, added to the list for a native reader.

## After the deploy

- Look at New post for Swap and Sell, and at Copy from a list… up to its counts, without copying or posting.
- A month later, count the Sell posts made since the deploy with no price at all. Before: 166 of 626.

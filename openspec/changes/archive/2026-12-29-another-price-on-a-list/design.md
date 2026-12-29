# Design

## Context

See proposal.md for the motivation. `list_entries` has no uniqueness on `(list_id, collection_slug)`, only on `(list_id, objekt_id)`, so an unbound list can hold a collection many times. Import already relies on it (`web-lists`, Import into an unbound list, "Two prices"). `addEntries` (`packages/api/src/services/list/entries.ts`) inserts a collection again when `skipDups` is false and puts the given price, QYOP and note on the new row.

`renderObjekt` in `features/list/list-view.tsx` reads `item[0]` for a combined card's price and note.

## Goals / Non-Goals

**Goals:** an owner finds a second price without instructions, and Combine never hides one.

**Non-Goals:** saying in data which version an entry is. The note is free text until Cosmo's metadata for a reprint is known.

## Decisions

### 1. A second entry, not a second price field

Each price needs its own label, and later perhaps its own reprint mark; an entry already carries a price, a QYOP flag and a note. A `price2` column would need a second note and changes in every reader of a price. Entries also copy, export, import and remove correctly today.

### 2. The existing endpoint

The dialog calls `list.addToList` with `{ from: { type: "collections", slugs: [slug] }, skipDups: false }`, built by `addToListInput`. `useAddToList` already invalidates the list and shows the error. The dialog adds its own success message, because Add to list shows its own too.

### 3. A new small dialog around `PriceFields`

`SetPriceDialog` edits existing entries by id and starts from their values; this one adds and starts empty. A mode flag would touch every line of it, so `add-price-dialog.tsx` is its own form, with the shared `PriceFields` and its `noteHint`. Save stays disabled until there is a price above 0 or QYOP: without one, the owner would only make a duplicate with nothing to tell it apart.

### 4. Where the action shows

In `menuItems`, after Set price, when `canPrice`, the list is unbound and nothing is compared. The same menu serves the card and the objekt view, which stays open after a price is added, so with Combine on it takes the new entry in as a want tile does (`everyCopyOf`). It is not in the select bar: one price for many ticked objekts is what Add to list does.

Owners look for it in Set price first, so that dialog has the button too when all its entries are one collection. It swaps the form in place (`SetOrAddPrice`), so there is one dialog and one place for focus to return to. What was typed in Set price is dropped. The post composer shares Set price and doesn't get the button: its sides are bound.

### 5. The range

A pure `entriesAsk(entries): StackAsk` in `list-price.ts` folds the entries, and `stackPriceText`, already used on Trade and in offers, words it. `groupAsk` in `features/offers/asking-total.ts` folds asks of another shape and `features/offers` imports from `features/list`, so it is not reused. `askText` wraps it for the list page and All objekts, in place of `formatPrice`: one entry reads as it did, and with neither a price nor QYOP the owner still reads "Set price" as a button.

The converted line folds the same way: each end through `formatConverted`, one amount when both read the same, and no line when conversion is off.

The range applies to bound lists too. The code is the same, and they hide a price in the same way.

### 6. The note on a combined card

A range says there are two prices, not which one is the reprint. So when the notes differ, the card lists each price with its note (`notedPrices`, drawn by `PriceLines`), oldest first, which is the order the owner added them in. Three lines at most, and "+2 more" opens the rest. Without notes there is nothing to tell apart and the range stays; one note for all is shown once, as before (`sharedNote`).

A long note is cut to the card's width, and pressing or hovering it opens it whole. The converted amount stays one line under them, as a range. Pressing a price edits that line's entries alone, which is what an owner means by it; the card's menu still sets all of them.

Several prices on one entry (the owner's idea, 2026-12-28) was weighed again and dropped: an original and a reprint are two objekts, a bound entry is one copy with one serial, and it needs a migration and a change to every reader of a price.

### 7. Set price over different values

With Combine on, Set price on a card changes every entry it stands for, starting from the first one's values, so one save would flatten the two prices. A line in the warning tone says so. It covers several ticked cards as well. In the select bar it takes what is ticked (Decision 9). Blocking was dropped: giving many objekts one price is what Set price is for.

### 8. Strings

| Key | en | ko | ja |
|---|---|---|---|
| `objekt_menu_add_price` | Add another price | 다른 가격 추가 | 別の価格を追加 |
| `list_add_another_price_desc` | Adds this objekt to the list again with its own price ({currency}) | 이 오브젝트를 별도의 가격으로 목록에 한 번 더 추가합니다({currency}) | このObjektを別の価格でリストにもう一度追加します（{currency}） |
| `list_add_another_price_note_hint` | Say which version this price is for | 어떤 버전의 가격인지 적어 주세요 | どのバージョンの価格かを書いてください |
| `list_add_another_price_note_placeholder` | e.g., Reprint | 예: Reprint | 例: Reprint |
| `list_set_price_one_desc` | Set the price for this objekt ({currency}) | 이 오브젝트의 가격 설정({currency}) | このObjektの価格を設定（{currency}） |
| `list_add_another_price_success` | Price added | 가격이 추가되었습니다 | 価格を追加しました |
| `list_set_price_differ` | These have different prices or notes. Saving gives them all the same ones. | 가격이나 메모가 서로 다릅니다. 저장하면 모두 같은 값으로 바뀝니다. | 価格またはメモが異なります。保存すると、すべて同じ内容になります。 |

The dialog's title is `objekt_menu_add_price`.

### 9. A combined card's tick is all its copies

The tick was the first entry's id. The select bar then changed or removed one copy of the card, Select all followed by one untick left a hidden copy ticked, and a new price took the card's lead and its tick with it. So on a list with Combine on, a tick, a shift range, the objekt view's tick and the bar's own untick all take every id of the card (`toggle(...ids)`, `SelectionOrder`, `ticksCopies`), and the bar's actions take exactly the ticked entries.

A card can still end up ticked in part: Combine turned on after one copy was ticked, a filter cleared, or a copy added. Its ticks are dropped (`partlyTickedCards`), as a set's are, since filling them in could widen a removal without the owner seeing it.

Remove from list says how many it removes when that is more than one. Add to list takes the ticked copies too; with Skip duplicates on, copies of one collection are sent once (`addToListInput`), or the message would count the second as already in the list. Want lists keep one tick per tile, which stands for its count, and the profile, Market and Objekts grids are unchanged.

### 10. Closing

Add another price can't be closed while it saves: it would add the entry with nothing said. A save started offline is the exception, since it waits for the network. When the card the objekt view was opened from has been drawn again, focus goes to the list's title, as it does for a set.

## Risks / Trade-offs

- [Cosmo gives reprints their own collection, so the two versions are two cards anyway] → the first task checks it, and the owner then decides whether this is still wanted.
- [The note is free text, so nobody can filter by version] → accepted until a reprint mark exists.
- [Two cards look like a mistake to a visitor when a note is missing] → the hint asks for one. It is not required, because the second price may be for another reason.
- [Adding to the list again with Skip duplicates on skips both] → unchanged and right.
- [Agent-written ko and ja] → a native reader checks them.

## Migration Plan

Web only. Rolling back leaves the extra entries, which today's page already shows.

`slim-list-entries` changes how the list page reads entries. It keeps each entry's own price and note, so either can go first.

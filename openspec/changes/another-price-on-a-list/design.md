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

### 5. The range

A pure `entriesAsk(entries): StackAsk` in `list-price.ts` folds the entries, and `stackPriceText`, already used on Trade and in offers, words it. `groupAsk` in `features/offers/asking-total.ts` folds asks of another shape and `features/offers` imports from `features/list`, so it is not reused. `askText` wraps it for the list page and All objekts, in place of `formatPrice`: one entry reads as it did, and with neither a price nor QYOP the owner still reads "Set price" as a button.

The converted line folds the same way: each end through `formatConverted`, one amount when both read the same, and no line when conversion is off.

The range applies to bound lists too. The code is the same, and they hide a price in the same way.

### 6. The note on a combined card

"Reprint" beside a range of two versions would be wrong, so the note shows only when every entry has the same one. `sharedNote(entries)` sits beside `entriesAsk`.

### 7. Set price over different values

With Combine on, Set price on a card changes every entry it stands for, starting from the first one's values, so one save would flatten the two prices. A line in the warning tone says so. It covers several ticked cards as well. In the select bar a ticked combined card stands for all its copies, as it does for Set ratio (`targets`); it used to stand for its first entry alone. Blocking was dropped: giving many objekts one price is what Set price is for.

### 8. Strings

| Key | en | ko | ja |
|---|---|---|---|
| `objekt_menu_add_price` | Add another price | 다른 가격 추가 | 別の価格を追加 |
| `list_add_another_price_desc` | Adds this objekt to the list again with its own price ({currency}) | 이 오브젝트를 별도의 가격으로 목록에 한 번 더 추가합니다({currency}) | このObjektを別の価格でリストにもう一度追加します（{currency}） |
| `list_add_another_price_note_hint` | Say which version this price is for, such as Reprint | 어떤 버전의 가격인지 적어 주세요(예: Reprint) | どのバージョンの価格かを書いてください（例: Reprint） |
| `list_add_another_price_success` | Price added | 가격이 추가되었습니다 | 価格を追加しました |
| `list_set_price_differ` | These have different prices or notes. Saving gives them all the same ones. | 가격이나 메모가 서로 다릅니다. 저장하면 모두 같은 값으로 바뀝니다. | 価格またはメモが異なります。保存すると、すべて同じ内容になります。 |

The dialog's title is `objekt_menu_add_price`.

## Risks / Trade-offs

- [Cosmo gives reprints their own collection, so the two versions are two cards anyway] → the first task checks it, and the owner then decides whether this is still wanted.
- [The note is free text, so nobody can filter by version] → accepted until a reprint mark exists.
- [Two cards look like a mistake to a visitor when a note is missing] → the hint asks for one. It is not required, because the second price may be for another reason.
- [Adding to the list again with Skip duplicates on skips both] → unchanged and right.
- [Agent-written ko and ja] → a native reader checks them.

## Migration Plan

Web only. Rolling back leaves the extra entries, which today's page already shows.

`slim-list-entries` changes how the list page reads entries. It keeps each entry's own price and note, so either can go first.

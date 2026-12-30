# Design

## Context

- Three shared pieces draw most of these texts: `SwitchRow` (`components/shared/switch-row.tsx`) and `OptionCheck` (`features/trade/composer-lists.tsx`) take a required text and always point `aria-describedby` at it; `FieldHint` (`composer/settings.tsx`) draws a field's hint, or its load error with Retry in the same element.
- `matchLines` (`post-kind-text.ts`) builds the "Matches …" lines, for the preview alone.
- The pencil in the preview opens `EditListDialog` from state inside `PickedSide`. The description note is in the settings column, a sibling of the preview.
- Every changed or removed key is read in the composer only (searched in `apps`, `packages` and `docs`). `trade_kind_*_desc` is read only through `KIND_DESC`, in the post type choice. The structure test fails on a key that no code reads, or that one language lacks.

## Goals / Non-Goals

**Goals:** the agreed words, true in every case the composer can show, with no control left pointing at a text that is gone.

**Non-Goals:** see proposal.md. The composer's saves and requests stay as they are.

## The text

Keys are `trade_composer_*` unless written in full. **The Korean and Japanese are a draft for a fluent reader.** They reuse the files' words: 보유 / 所持 for Have, 희망 / 希望 for Want, 거래 / 取引 for Trade, 마켓 / マーケット for Market, 저장 / 保存 for Save.

### Changed (23)

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `trade_kind_swap_desc` | Fill Have, Want or both. | 보유나 희망, 또는 둘 다 채우세요. | 所持、希望、またはその両方に追加してください。 |
| `trade_kind_sell_desc` | Buyers find it on Trade and Market, with your prices. | 거래와 마켓에 설정한 가격으로 표시되어 구매자가 찾을 수 있습니다. | 取引とマーケットに設定した価格で表示され、購入者が見つけられます。 |
| `trade_kind_buy_desc` | Pay for objekts you want. No swaps. | 원하는 오브젝트를 돈을 내고 삽니다. 교환은 하지 않습니다. | 欲しいObjektを購入します。交換はしません。 |
| `name_hint` | Up to 60 characters. | 최대 60자입니다. | 60文字までです。 |
| `description_label` | Description (optional) | 설명(선택) | 説明（任意） |
| `remove_on_receive_desc` | Only ones you added by hand, one for each copy you get. | 직접 추가한 것만, 한 장 받을 때마다 한 장씩 빠집니다. | 手動で追加したものだけが、1枚受け取るたびに1枚ずつ外れます。 |
| `also_pay_hint` | Also shows as WTB, so sellers find you. | WTB로도 표시되어 판매자가 찾을 수 있습니다. | WTBとしても表示され、販売者が見つけられます。 |
| `also_pay_needs_want` | Add something to Want first. | 먼저 희망에 추가하세요. | 先に希望に追加してください。 |
| `also_swap_hint` | Optional: fill Want with what you'd swap for. | 선택 사항: 교환으로 받고 싶은 것을 희망에 채우세요. | 任意：交換で欲しいものを希望に追加してください。 |
| `preview_desc` | Objekts, rules and side settings save right away. The rest waits for Save. | 오브젝트, 규칙, 각 쪽의 설정은 바로 저장됩니다. 나머지는 저장을 눌러야 저장됩니다. | Objekt、ルール、各側の設定はすぐに保存されます。それ以外は「保存」を押すと保存されます。 |
| `follows_list` | Follows this list: changes go both ways. | 이 목록을 따릅니다. 변경 사항은 양쪽에 모두 반영됩니다. | このリストに連動します。変更は双方に反映されます。 |
| `unshown_some` | {count} won't show on Trade: not on your linked profiles, or can't be transferred. | {count}개는 거래에 표시되지 않습니다. 연결된 프로필에 없거나 전송할 수 없습니다. | {count}件は取引に表示されません。連携中のプロフィールにないか、譲渡できません。 |
| `unshown_all` | None will show on Trade: not on your linked profiles, or can't be transferred. | 거래에 표시되는 것이 없습니다. 연결된 프로필에 없거나 전송할 수 없습니다. | 取引に表示されるものはありません。連携中のプロフィールにないか、譲渡できません。 |
| `description_follows` | Description comes from {list}. | 설명은 {list} 목록에서 가져옵니다. | 説明は{list}のものが使われます。 |
| `add_source_owned` | What {profile} holds. | {profile}이(가) 보유한 오브젝트입니다. | {profile}が所持しているObjektです。 |
| `add_price_hint` | Objekts already on the list keep their price. | 이미 목록에 있는 오브젝트는 기존 가격을 유지합니다. | すでにリストにあるObjektは元の価格のままです。 |
| `all_desc` | {count} on this list. | 이 목록에 {count}개. | このリストに{count}個。 |
| `copy_into_desc` | A one-time copy: later changes to the list don't reach this post. | 한 번만 복사합니다. 이후 목록을 바꿔도 이 게시물에는 반영되지 않습니다. | 一度だけコピーします。あとでリストを変えても、この投稿には反映されません。 |
| `follow_desc` | Changes go both ways: list to post, and post to list. | 목록의 변경은 게시물에, 게시물의 변경은 목록에 반영됩니다. | リストの変更は投稿に、投稿の変更はリストに反映されます。 |
| `stop_follow_desc` | Keep a copy of what it holds now, or start empty. The list stays as it is. | 지금 담긴 것을 복사해 두거나 비워서 시작하세요. 목록은 그대로 남습니다. | 今の内容をコピーして残すか、空の状態から始めてください。リストはそのまま残ります。 |
| `list_untransferable_one` | 1 not transferable | 1개는 전송할 수 없습니다 | 1件は譲渡できません |
| `list_untransferable_some` | {count} not transferable | {count}개는 전송할 수 없습니다 | {count}件は譲渡できません |
| `list_untransferable_remove` | Remove | 제거 | 削除 |

### New (8)

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `untransferable_one` | 1 not transferable, so it won't show on Trade. | 1개는 전송할 수 없어 거래에 표시되지 않습니다. | 1件は譲渡できないため、取引に表示されません。 |
| `untransferable_some` | {count} not transferable, so they won't show on Trade. | {count}개는 전송할 수 없어 거래에 표시되지 않습니다. | {count}件は譲渡できないため、取引に表示されません。 |
| `untransferable_all` | None will show on Trade: {count} not transferable. | 거래에 표시되는 것이 없습니다. {count}개는 전송할 수 없습니다. | 取引に表示されるものはありません。{count}件は譲渡できません。 |
| `unowned_one` | 1 no longer yours, so it won't show on Trade. | 1개는 더 이상 내 것이 아니어서 거래에 표시되지 않습니다. | 1件はもう所有していないため、取引に表示されません。 |
| `unowned_some` | {count} no longer yours, so they won't show on Trade. | {count}개는 더 이상 내 것이 아니어서 거래에 표시되지 않습니다. | {count}件はもう所有していないため、取引に表示されません。 |
| `unowned_all` | None will show on Trade: {count} no longer yours. | 거래에 표시되는 것이 없습니다. {count}개는 더 이상 내 것이 아닙니다. | 取引に表示されるものはありません。{count}件はもう所有していません。 |
| `list_untransferable_remove_one` | Remove 1 that can't be transferred | 전송할 수 없는 1개 제거 | 譲渡できない1件を削除する |
| `list_untransferable_remove_some` | Remove {count} that can't be transferred | 전송할 수 없는 {count}개 제거 | 譲渡できない{count}件を削除する |

### Removed (22), in all three files

- On the page: `lists_prompt`, `sale_note`, `description_hint`, `hide_serial_desc`, `currency_desc`, `also_swap_off_hint`.
- Match lines: `match_have`, `match_want`, `match_both`, `match_also_pay`, `match_sell`, `match_sell_swap`, `match_buy`, `pick_list`.
- Sheets: `add_source_want`, `add_tray_empty_stacked`.
- No linked profile: `have_needs_profile` and `sale_needs_profile`. `side_start_hint_profile`, which the preview already showed, is now the only text and is the link.
- Headings of the settings, which now read as the preview's: `have_heading`, `want_heading`, `sale_heading`.
- Merged into another key: `unshown_one` into `unshown_some`, which reads "1 won't show on Trade: …" word for word.

`add_tray_empty` ("Tap cards to tick them.") and `add_unbound` keep their text. The Edit list button reads `list_edit_title`, which exists.

## Checked against the code

| Text | Holds? |
| --- | --- |
| "one for each copy you get" | Yes. Each verified leg takes one copy off (`services/list/received.ts`, `removeReceived`), so two copies take two off. |
| "changes go both ways" | Yes for objekts, prices, counts, rules and an objekt's or rule's own ratio: both pages write the same list. The side's settings are changed through Edit list, on the list itself. The post's own ratio line is the post's (`ratio-line.ts`) and never reaches the list, but it is not drawn on the side. |
| "save right away" on Edit post | Yes for a side the post has, and for the objekts and rules of a side started during the edit: they are stored at once, and only the side's place in the post waits for Save. Settings of a side not started yet are page state until its first objekt (`side-settings.tsx`, `StartedSideFields` against `draft`); such a side has nothing to lose but a switch or a currency. |
| "The rest waits for Save" | Kind, options, name, description, the ratio line, "Open to other offers", and which list a side follows. |
| "Also shows as WTB" | Yes on Swap, and on Sell with Wants: both save Wants open to buying, and the post is tagged and listed under WTB. Buy never shows the option. |
| "Trade and Market, with your prices" | Yes, with and without swaps: every sale side is bound to a profile and has a currency. |
| "Add something to Want first" | Yes. The option is disabled until Wants is started; adding an objekt or rule, copying or following a list all start it. |
| "no longer yours" | An entry is left out when it can't be transferred or no linked address owns it (`services/trade/feed/unshown.ts`). A left-out copy that can be transferred is therefore not owned, as long as the list's own profile is still linked. A listed collection, or a list of an unlinked profile, doesn't say which, and reads "not on your linked profiles, or can't be transferred", which holds for an objekt the viewer still owns on an unlinked profile. |
| "keep their price" | Yes, and their note. An add skips what is there. |
| "Tap cards to tick them", have or sale side | Yes for one copy. A card for several opens its serials, and says so itself ("Choose from 5 serials"). |

## Decisions

### 1. A text that is gone takes its `aria-describedby` with it

`SwitchRow`'s `description` and `OptionCheck`'s `hint` become optional. Without one, the element is not drawn and the control has no `aria-describedby`. Other users of `SwitchRow` pass a text and are unaffected. The currency field loses its hint and its `aria-describedby`.

The description field keeps `FieldHint` for its load error alone: `FieldHint`'s text becomes optional, and the field points at it only while the read has failed. One helper decides "failed" for both.

*Alternative:* keep the removed texts for screen readers. They repeat the label there too.

### 2. What a disabled control keeps

- "Also pay" keeps its reason (`also_pay_needs_want`).
- Add objekts, Copy and Add rule on a side that can't start keep theirs (`side_start_hint_*`), untouched.
- Post, disabled on an empty Swap post, had "Pick at least one list." in the preview. "Fill Have, Want or both.", under the post type, now says it. Sell and Buy never had such a line.
- "Set a currency first." stays by the buttons it disables.

### 3. The preview shows tags only

`matchLines`, its test block and the polite live region around it go. The region announced a new match line after each change. The post type choice and the "also pay" box already read out their own text when they are reached, so nothing replaces it. `previewTags` stays.

The Edit post line shows when `request.replaces` is set, which is what makes it Edit post, so the preview needs no new prop. Post again has `again` and no `replaces`, so it shows nothing.

### 4. The description note has its own Edit list state

A small component in `settings.tsx` holds the note, the button, its open state, its ref and an `EditListDialog` with `showTradeLine={false}`. The page passes the lead list's slug beside its name.

- **Focus:** `finalFocus` is the note's own button, as the pencil does with its own.
- **One at a time:** the dialog is modal, so the other button can't be reached while one is open. No shared state is needed.
- **Screen readers:** the button reads "Edit list" and is described by the note, which names the list. The pencil stays "Edit {list}".
- A list deleted in another tab empties the side, which takes the note and its form with it, as it does for the pencil.

*Alternative:* lift the pencil's state to the page and share one dialog. It needs a role and an opener passed through two components, to prevent something the modal already prevents.

### 5. Add objekts

- **Wants has no description.** `SheetDescription` is optional in the sheet: the popup sets `aria-describedby` only while one is drawn, and warns about nothing. So nothing is kept for screen readers either.
- **Unbound list:** the empty state keeps the line, at every width. The sheet description, hidden on a phone, no longer repeats it.
- **Tray:** with one empty text left, `TickedTray` loses its `emptyText` prop.

### 6. Fewer keys where the words are the same

"1 won't show on Trade" is `unshown_some` with 1.

### 7. The post type's text keeps its height

Its `min-h-8` stays. Texts are one line on most widths and two on a narrow phone or in some languages, and the room keeps the page still when the kind changes.

### 8. The not-transferable line

`RemoveUntransferable` draws the count itself ("3 not transferable") beside Remove, on the list page and in the preview. Remove is the size of Edit list (`xs`, 24 px from `sm`) and has one message of its own as its accessible name, "Remove 3 that can't be transferred", which starts with the visible word in English and holds it in Korean and Japanese. Building the name from two texts read wrong in those two. The confirmation asks what it asked. Closing it returns focus to Remove; after removing, the button is gone and focus goes to the side's Add objekts, or the list's title.

In the preview the line becomes the `untransferable_*` text with the warning icon, and each objekt left out is counted once: those not transferable there, those no longer owned in `unowned_*`, and those whose reason isn't certain in `unshown_*`. Two lines whose counts overlapped ("5 won't show" over "2 not transferable") read as 7.

When the whole side is left out and no one reason covers it, no line by reason would say that none will show, so `unshown_all` takes the place of the `unowned_*` and `unshown_*` lines, and Remove keeps its plain "2 not transferable". That count overlaps the line above it, which has no number to add it to. While `list.find` is loading, the lines that depend on the list's profile wait; if it fails, the reason is treated as not certain.

### 9. No linked profile is said once a side

Has and Selling have nothing to set without a profile, so their section and heading are not drawn (a followed side still says what it follows). The preview's reason under the disabled buttons is the link to `/account/profiles`. Unlinking keeps lists, so a started have or sale side draws the same link under its heading.

### 10. Headings, preview and keyboard

- The settings are headed by `LIST_TYPE_LABEL`, as the preview is, so they say Have, Want and Sale like the texts.
- Until a post type is picked the preview would be a box with its title alone, so it is not drawn.
- The post type's text describes the radio group and the checked radio: some screen readers skip a group's description while arrowing.
- On a phone the sticky Save bar covered what Tab reached. The bar sets `scroll-padding-bottom` on the page, as the offer builder's does. A scroll margin on the columns was not enough: a focused textarea scrolls by its caret, which ignores the margin.

## Risks / Trade-offs

- [`one-ratio-per-post` also modifies "All objekts sheet in the composer", and is built but not archived] → This delta is written on top of that change's text, so `one-ratio-per-post` is archived first and this change after it. The other order would undo this edit. `picker-own-filters` and `honest-post-kinds` modify none of the requirements here.
- [Someone relied on "When both ways match, they show under Can swap"] → Trade's "?" has it.
- [The Korean and Japanese are not a native reader's] → listed as follow-up in tasks.md.

## Migration Plan

No migration and no API change. The web deploys alone, and rolling back its image restores the old texts.

## After the deploy

Nothing to check that a local copy can't show.

None. The owner settled the wording: "one for each copy you get", "Optional: fill Want with what you'd swap for.", "{count} on this list." with no line about tapping cards, and the line about side settings saving right away stays.

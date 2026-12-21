# Tasks

Every task ends with `bun run check` passing at the root. Nothing here writes to production. No `git stash`.

## 1. Person header counts posts

- [x] 1.1 `person-row-view.tsx` shows `posts.length` through `trade_person_posts` and `trade_person_posts_one`; the list count and the `isEmptySide` import are gone.
- [x] 1.2 `trade_person_lists` and `trade_person_lists_one` become the post keys in en, ko and ja, and `bun run paraglide:compile` is run.
- [x] 1.3 Delta for `web-trade-browse` "Trade card", with the post count in the header and three scenarios. `openspec validate trade-card-wording --strict` passes.

## 2. Sale-post rule line

- [x] 2.1 `trade_offer_rule_top_up_only` reads "Takes money only, no objekts in offers" in en and the matching ko and ja lines; and the composer preview sentence `trade_composer_offer_rule_top_up_only` matches it; "top-up" stays in the offer builder.
- [x] 2.2 design.md records the new wording for the archive of `post-offer-rules`.

## 3. Proof

- [ ] 3.1 Local browser proof, with local data only: a person with several posts shows "N posts" on Browse, For you, the person page and the post page (on the post page with "Show N more" the number is the person's total); a person with one post shows "1 post"; a closed post with no want list reads the new line on its Want and in Your posts, in en, ko and ja.
- [ ] 3.2 After the deploy (the owner's step), repeat the check on production, read-only, signed out.

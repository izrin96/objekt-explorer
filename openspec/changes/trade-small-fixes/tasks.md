# Tasks

Every task ends with `bun run check` passing at the root. Nothing here writes to production. No `git stash`.

## 1. Edit post Save

- [x] 1.1 `saveUnchanged` in `composer/link.ts`, with tests, and the Save button disabled by it in `composer/page.tsx`.
- [x] 1.2 ADDED requirement "Edit post Save" in `web-trade-browse`. `openspec validate trade-small-fixes --strict` passes.

## 2. Artist in the rule label

- [x] 2.1 `ruleLabel` takes `artistTitle`; `useRuleText` replaces `ruleText`; the label test covers ARTMS, and `ruleLine` stays `any artms`.

## 3. Proof

- [ ] 3.1 Local browser proof: Edit post is disabled when opened and enabled after a rename, a kind change, a list change, and disabled again when an option is put back; a new post posts as before; leaving with a change still asks.
- [ ] 3.2 A want list with an ARTMS rule reads "ARTMS · ..." on the Rules strip, a rule tile and the composer; its Discord text and CSV still read "any artms".

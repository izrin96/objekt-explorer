# Design

## Context

Read at `894cc16c`. Edit post's Post button was disabled only by `!plan?.ok`. The leave guard already used `picksChanged(start, choice, typed)`, a touched-based check against the picks the page opened on.

## Decisions

### 1. Save reuses the guard's notion of changed

`saveUnchanged` (`composer/link.ts`) is `picksChanged` against the stored post. The name and the description count once touched, even when retyped to the old text; the kind, options and lists compare by value, so putting one back reads as unchanged. The guard uses the same comparison but against the page's start rather than the stored post, so the two disagree in one case: a composer opened with a list already added, after that list is removed, has Save disabled while leaving still asks. That is left as it was. The open-to-offers switch resets itself when put back to the stored value, so it does not stay touched.

### 2. The baseline is the stored post

The guard compares with `start`, the picks the page opened on. A list's Edit post or a near fix can open the composer with a list already added to the post (`startForList`); against `start` Save would stay disabled although the post would change. Save compares with `startForPost(lists, start.replaces)`. The guard is left as it is: opening on an added list and leaving still asks nothing, which is a base behaviour this change does not touch.

### 3. The artist in a rule label

`ruleLabel` takes an optional `artistTitle` and falls back to `artistName`, so callers that pass none (and `ruleLine`) keep their text. The web passes `getArtist(id)?.title` from the artist data the site already loads, through `useRuleText`, which replaces `ruleText` at its ten call sites. `ruleLine` is the only function Discord, CSV and share text call; it is not given the option.

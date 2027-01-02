# Design

## Context

See proposal.md for the four faults. What shapes the approach:

- `loadBrowse` (`features/trade/browse-loader.ts`) starts the list and waits for it on the server only (`awaitOnServer`). In the browser it never waits, which is why For you opens well from the tabs.
- The Can swap number is not in the loader. `MatchingControls` reads it when it mounts, beside the list.
- The list and the number share a ranking, but only in one order. Under Any the list ranks everyone and caches it for 5 minutes, and the number reads that cache. Read at the same time on a cold cache, the number finds nothing there and ranks the mutual people by itself (`getMutualPeople`, `matches/mutual.ts`): a second heavy read.
- A page that streams data can hydrate after that data has arrived. React then draws rows where the server's HTML has placeholders. The profile route avoids this by not reading on the server (`routes/@{$nickname}/route.tsx`).

## Goals / Non-Goals

**Goals:** the first paint no longer depends on the list; nothing moves once the list shows; no more database work than today.

**Non-Goals:** a faster list; a general streaming helper, since one page needs it.

## Decisions

### B7: the server starts the list for For you and doesn't wait

`loadBrowse` awaits on the server only for Browse. For For you the read still starts there, and the router's query integration sends its result down the same response. The browser picks up that read and doesn't start its own.

- **Chosen over reading only in the browser,** which is one line and has no traps. The list would then start after the scripts load and run, so it would come later than today, most of all on a phone, and a list already in the cache would lose its head start.
- **Browse stays as it is.** It is public, its list is quicker, and its HTML holds real rows.

What this needs:

1. **The first draw matches the server's.** Until `useHydrated()` is true, `BrowseView` treats For you's list as not there yet: one value derived from `query.data`, used for the rows, the collections (and so the name on the collection chip), and the choice between placeholders, error and list. Gating only the branch would leave the chip's name wrong.
2. **A failed read keeps its reason.** A streamed rejection is replaced by a bare "redacted" error, so the rate limit would lose its words. In `router.tsx`, `defaultOptions.dehydrate.shouldRedactErrors` returns false for a refusal (`isClientError`); `orpcErrorAdapter` already carries those to the browser. A server failure stays redacted.
3. **A failed read shows its error at once.** The browser's retries would only ask the same failed promise again, about 7 seconds of grey rows for nothing. `defaultOptions.hydrate.queries.retry` is false: it holds for the streamed attempt only, since the page's own options take over for Retry. Today the server doesn't retry either. A read that fails before the page hydrates is asked again by the page itself, with its usual retries.

4. **The compressed page goes out piece by piece.** Gzip kept the end of the first part, which holds the scripts' data, until the list was done: on the built server the grey rows showed at 0.1 s and nothing could be pressed before 6.3 s. `compressResponse` now flushes HTML after every chunk, as it does an event stream. It holds for every page: the five measured grew by 1 to 6%. The dev server doesn't compress, so this shows only on a build.

5. **A list that never comes is read by the page.** When the connection drops after the page is usable, the streamed read never settles: no error, no Retry, and the same dead promise for anyone who asks again. Chrome fires no event for a document that breaks off (no `load`, no error, `readyState` stays "loading"), so only time can tell. After 15 seconds `useCutFeed` cancels a read that is still pending and the page reads the list itself. The timer outlives the page, since a viewer who leaves and comes back in the app meets the same dead read. A list that truly takes longer is read twice; that is rare, and under Any the second read shares the first one's ranking. The router's limit of 60 seconds on a stream is covered too.

Points 2 and 3 came from reading `@tanstack/query-core` 5.108.9 and were proven in task 1.1. The client script is `async`, so the page becomes usable while the response is still open.

### B5: the number is read after the list, in a place held for it

- **After, not with.** The audit suggested loading the number together with the list. Once the server stops waiting, that would run the two rankings side by side on every cold opening. So the number's query is enabled once the list for the current choice is there, and reads what the list cached. It comes slightly later than it could.
- **The place.** `MutualButton` always draws a hidden span as wide as two digits, empty until there is a number to show. It stays empty for a number of zero or a failed count: on a phone, taking it away put the button back on the line above and moved the list up 36 px. "99+" is a few pixels wider; at 1280 px the row has about 115 px to spare once Reset is gone.
- **Reset filter is left out of the row while it can do nothing** (chosen by the owner). `BrowseFilters` renders `ResetButton` only when `filtering`. The shared button and the other pages stay as they are. On a press that removes it, focus moves with `focusIfLost` to the first visible control on the row. The sheet's Reset is in a footer of its own, so it stays greyed there.
- **Kept greyed** was the alternative: nothing would jump, but Reset would always stand alone on a second line at 1280 px.

### B6: one waiting state for both tabs

While `query.isPlaceholderData` and rows show:

- The rows get `inert` and the dimming they have today. `inert` stops presses and focus, and hides the rows from a screen reader.
- A `Spinner` stands over their top in a strip of no height, sticky below the top bar, so it takes no room and is still seen after scrolling. It is hidden from screen readers, like the one in `spin-outcome.tsx`.
- One status line in `BrowseView` carries the words. It is always in the page and only its text changes, since a screen reader may skip a status that arrives with its text already in it: loading, then nothing, the error, or that there are no posts. It and the spinner stand **outside** the list's region: the region is `aria-busy`, which lets a screen reader hold back anything inside it, and the spinner would be dimmed too.

A spinner in a line of its own above the list would push the list down, which is B5 again. A spinner in the pressed control would need one in every filter.

### B8: Not on Trade goes inside the fold

- `NotOnTrade` moves into the `CollapsiblePanel`, under the posts, without its own card border; its heading becomes an `h3`. The line gets a plain muted `MetaItem`, "6 not on Trade", after idle and nothing left. It is no badge: those two need something done, this doesn't.
- **What opens it** (chosen by the owner): an idle or empty post, as today, and not an unfinished one. Otherwise one forgotten draft would open the fold, and every listed post with it, on each visit.
- **Nothing on Trade:** the "You have no posts on Trade" card gets the same count and Show / Hide when there is something to fold, and starts open, so a first draft still shows its Continue.
- One function in `my-posts-summary.ts` decides the start, with tests. The saved choice stays `myPostsShown`: one control, one memory.
- Both reads are waited for before the row replaces its placeholder, so the count doesn't arrive late and wrap the line. If the drafts can't be read, the row shows without the count, as today it shows without the section.

New text, one line, to be checked with `better-writing` at build: "{count} not on Trade"; ko "거래에 없음 {count}"; ja "未掲載 {count}", the pair of 掲載中.

## Risks / Trade-offs

- **The list could hydrate into a mismatch** → the gate in B7, checked with a list that is already cached, which is the fast case.
- **A cached list shows grey rows for a moment** where today it is in the HTML → accepted; they last until the scripts run.
- **The response stays open as long as the list takes**, so the browser's tab keeps its loading sign. The router ends an unfinished stream after 60 seconds; the slowest For you on record took 29 seconds, read from a laptop.
- **A proxy could hold the response back until it is complete**, and the page would be as blank as today → check after the deploy.
- **People who hid their posts before** will find their unfinished ones folded too → the count on the line says so.
- **Two open changes edit one requirement.** `trade-row-hints` also rewrites "Matches and Compare with", in another sentence. This change edits only its Phone scenario. Whichever is archived second must copy that requirement again from the main spec first, or it undoes the other.
- `trade-pages-fixes` also adds lines to the three message files: an ordinary merge.

## Migration Plan

Web only. To go back, deploy the web before it; nothing is stored in a new form.

## After the deploy

- Time the first byte and the end of `/trade/for-you` again, signed in to the same test account. This is a production read and needs the owner's yes. Before, on 2027-01-02 at 07:58 UTC, three loads in a row, from a laptop: first byte after 2.1, 1.6 and 1.5 s, end after 2.3, 1.8 and 1.7 s. That is one account, and it includes the network and everything else the page reads.
- See that the grey rows really come first through the production proxy, with a cold cache.
- Sentry: no new hydration errors on `/trade/for-you`. Its filter for those stays on, so also look at the browser's console.

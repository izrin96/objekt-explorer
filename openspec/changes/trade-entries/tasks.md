These rules hold for every task:

- **Git.** No task commits, pushes or uses `git stash`. A checkpoint is a WIP commit, made only with the owner's approval.
- **Production.** The root `.env` is production, and every local run uses `.env.local`.
  - A production read runs only with the owner's go-ahead for that run. It uses `PGOPTIONS='-c default_transaction_read_only=on'` and never prints a connection string or secret.
  - Production migrations and deploys are the owner's.
- **Local data.** Applying a migration to the local database, and each local test row (a list, a post, an entry), needs the owner's approval for that action. A mutation against production is verified up to the request boundary and recorded as "read-only verified".
- **"Checks pass"** means lint, typecheck and build for the touched package:
  - for `@repo/db` and `@repo/api`: `bun run lint --filter=<pkg>`, `bun run typecheck --filter=<pkg>` and `bun run build --filter=web`, which bundles them;
  - for `web`: `bun run lint --filter=web`, `bun run typecheck --filter=web` and `bun run build --filter=web`.
- **Tests** cover pure modules only, never the database.
- **`.tsx` changes** load `vercel-react-best-practices` first (the hook requires it).
- **Comments** state only a non-obvious why.
- **Browser checks** use the `browser-use` CLI against the automation Chrome (`BU_CDP_URL`), in a tab of the task's own by target id; a signed-out pass runs in an isolated browser context; a login form is submitted only after the page has hydrated, and a credential that leaks into a URL or log is reported to the owner at once.
- **Strings.** Every new user-facing string is a Paraglide message in `en`, `ko` and `ja` (task 3.16). The Discord text and the CSV export stay English and untouched.
- **The parked mirror.** Nothing here builds `trade_entries`. The local database still holds that table, its five triggers and its row in `drizzle.__drizzle_migrations` (design.md, Parked); leave them unless the owner approves dropping them. They do not fire on anything these tasks run.

Group 1 is cleanup C1. Group 2 is deploy A, live since 2026-11-29. Group 3 is deploy B.

## 1. Cleanup C1

- [x] 1.1 Migration `packages/db/migrations/20261124163756_drop_multi_post_asks` written: `lock_timeout` 3 s, then `ALTER TABLE "user" DROP COLUMN IF EXISTS "multi_post_asks"`. Its snapshot holds no `trade_entries`.
- [x] 1.2 `grep -rn "multi_post_asks\|multiPostAsks" packages apps --include='*.ts' --include='*.tsx'` finds only `packages/api/src/schemas/user.test.ts`, which checks that the input schema strips the old key.
- [x] 1.3 Docs: drift check 2's "until `shared-lists`" reworded in `apps/worker/src/script/trade-post-drift.ts`, `apps/worker/AGENTS.md` and `packages/db/AGENTS.md`; the `multi_post_asks` sentence in `packages/db/AGENTS.md` says the drop migration removes it.
- [x] 1.4 With approval, apply it locally (`bun run --filter=@repo/db db:migrate`), then confirm read-only that the local column is gone and `bun run --filter=@repo/db db:generate` reports no change.
- [x] 1.5 Hand the owner the folder for a migrate run of its own, never together with deploy A's (design.md, Deploy plan): commit and migrate it before deploy A's folder is committed. With the owner's go-ahead after it runs, read-only on production: `SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user' AND column_name = 'multi_post_asks'` reads 0. Record it in design.md under a new `## As built` heading.

## 2. Deploy A: post-only lists and post numbers (nothing visible)

**Assumes** Open Question 2's per-owner scheme and Open Question 8's listing split (design.md). If the owner answers either otherwise, stop before 2.1.

- [x] 2.1 In `packages/db/src/schema.ts`:
  - in `lists`, after `removeOnReceive`:

    ```ts
        /** a list that only backs a Trade post's side: made by the composer, never shown where lists are managed */
        postOnly: boolean("post_only").notNull().default(false),
    ```

    and in its table checks, after `lists_ratio_range`:

    ```ts
        check("lists_post_only_trade_side", sql`NOT ${t.postOnly} OR ${t.listType} IN ('have', 'sale', 'want')`),
        check("lists_post_only_no_profile_slug", sql`NOT ${t.postOnly} OR ${t.profileSlug} IS NULL`),
    ```

  - in `tradePost`, after `takesSwaps`:

    ```ts
        /** the owner's running post number, shown as `#P-001`; trigger `trade_post_number_fill` sets it on every insert, so the default is never stored */
        number: integer("number").notNull().default(0),
    ```

    and in its indexes, after `trade_post_want_list_id_idx`: `uniqueIndex("trade_post_user_number_uniq").on(t.userId, t.number),`
  - directly after `tradePost`:

    ```ts
    /** Each owner's last `trade_post.number`, so a deleted post's number never returns. No key to `user`: a user row is scrubbed, never deleted. */
    export const tradePostNumber = pgTable("trade_post_number", {
      userId: text("user_id").primaryKey(),
      last: integer("last").notNull(),
    });
    ```

  Every name used is already imported. Add nothing to `relation.ts`. Checks pass for `@repo/db`.

- [x] 2.2 From `packages/db`, run `bun run db:generate --name=post_only_lists`. Verify the new `migration.sql` holds exactly: `CREATE TABLE "trade_post_number"`, `ALTER TABLE "lists" ADD COLUMN "post_only" boolean DEFAULT false NOT NULL`, `ALTER TABLE "trade_post" ADD COLUMN "number" integer DEFAULT 0 NOT NULL`, `CREATE UNIQUE INDEX "trade_post_user_number_uniq"`, and the two `ADD CONSTRAINT … CHECK` on `lists`. Run `bun run db:generate` again: no change.

- [x] 2.3 Rewrite that `migration.sql` to the file below. Keep drizzle's own text for each generated statement, only in this order; the rest is written by hand.

  ```sql
  -- While this waits for lists, every later reader and writer of lists queues behind it, so give up
  -- after 1 s (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
  SELECT set_config('lock_timeout', '1s', true);--> statement-breakpoint
  -- lists first, holding nothing, then trade_post at once or fail, as hidden_trade_post_by_row does:
  -- a read holding trade_post while queued behind us on lists would deadlock a wait.
  LOCK TABLE "lists" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
  LOCK TABLE "trade_post" IN ACCESS EXCLUSIVE MODE NOWAIT;--> statement-breakpoint
  CREATE TABLE "trade_post_number" (
  	"user_id" text PRIMARY KEY,
  	"last" integer NOT NULL
  );
  --> statement-breakpoint
  ALTER TABLE "lists" ADD COLUMN "post_only" boolean DEFAULT false NOT NULL;--> statement-breakpoint
  ALTER TABLE "lists" ADD CONSTRAINT "lists_post_only_trade_side" CHECK (NOT "post_only" OR "list_type" IN ('have', 'sale', 'want'));--> statement-breakpoint
  ALTER TABLE "lists" ADD CONSTRAINT "lists_post_only_no_profile_slug" CHECK (NOT "post_only" OR "profile_slug" IS NULL);--> statement-breakpoint
  ALTER TABLE "trade_post" ADD COLUMN "number" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
  -- each owner's rows by creation, so the oldest post is #P-001
  UPDATE "trade_post" tp SET "number" = r."n"
  FROM (
    SELECT "id", row_number() OVER (PARTITION BY "user_id" ORDER BY "created_at", "id") AS "n"
    FROM "trade_post"
  ) r
  WHERE tp."id" = r."id";--> statement-breakpoint
  INSERT INTO "trade_post_number" ("user_id", "last")
  SELECT "user_id", max("number") FROM "trade_post" GROUP BY "user_id";--> statement-breakpoint
  CREATE UNIQUE INDEX "trade_post_user_number_uniq" ON "trade_post" ("user_id","number");--> statement-breakpoint
  -- The counter row's lock orders one owner's inserts, and every writer, an older build included, gets a number.
  CREATE FUNCTION "trade_post_number_fill"() RETURNS trigger LANGUAGE plpgsql AS $$
  BEGIN
    INSERT INTO trade_post_number (user_id, last) VALUES (NEW.user_id, 1)
    ON CONFLICT (user_id) DO UPDATE SET last = trade_post_number.last + 1
    RETURNING last INTO NEW.number;
    RETURN NEW;
  END $$;--> statement-breakpoint
  CREATE TRIGGER "trade_post_number_fill" BEFORE INSERT ON "trade_post"
    FOR EACH ROW EXECUTE FUNCTION "trade_post_number_fill"();
  ```

  Verify `bun run db:generate` reports no change (drizzle does not track the function or trigger) and checks pass for `@repo/db`.

- [x] 2.4 Server listings, in `packages/api`:
  - `src/schemas/list.ts`: `ownListSchema = publicListSchema.extend({ postOnly: z.boolean().optional() })` with type `OwnList`, used by `currentUserOutputSchema` (`schemas/user.ts`) and returned by `fetchOwnedLists`. Not on `baseListSchema`: that feeds `profileListsOutputSchema` and `findPublicOutputSchema`, both on `/api/v1` (review finding, 2026-11-25).
  - `src/services/list/read.ts`, `heldProfileLists` (lines 175-184): add `postOnly: false` to the returned object beside `profileAddress`. It is the scope of `fetchOwnedLists("profileAddress")` (`GET /profiles/{address}/lists`, `routers/list-entries.ts:67-77`) and of `fetchListPreviews({ profileAddress })` (`profilePreviews`, `:79-82`).
  - same file, `fetchListPreviews` (line 246): the slug scope becomes `{ slug: { in: source }, postOnly: false }`, so `GET /lists/previews` never previews one.
  - same file, `fetchOwnedLists` (lines 186-229): add `postOnly: true` to `columns`, and in the returned map keep `postOnly` only when `column === "userId"` (drop it from the profile path, whose rows are all `false`), so `GET /profiles/{address}/lists` keeps its shape.
  - Leave untouched, and say so in the review: `list.find` and `list.findPublic` (`routers/list-crud.ts:27-44`; the offer page resolves `to` through `findPublic` in `apps/web/src/features/trade/offer-loader.ts`), `services/compare.ts:41`, chat card reads, `services/offer/picker/mine.ts`, every Trade, Market and want-alert read.

  Verify with the dev server: `/api/v1/spec.json` shows no `postOnly` on `/profiles/{address}/lists` items. Checks pass for `@repo/api`.

- [x] 2.5 Pure modules and tests:
  - `packages/api/src/schemas/trade-post.ts`: `export function postLabel(n: number): string`, returning `` `#P-${String(n).padStart(3, "0")}` ``, and throwing a `RangeError` unless `Number.isSafeInteger(n) && n >= 1`. In `trade-post.test.ts`, a `describe("postLabel")` with: 1 gives `#P-001`; 42 gives `#P-042`; 999 gives `#P-999`; 1000 gives `#P-1000` (padding never cuts); 123456 gives `#P-123456`; 0, -1, 1.5 and `NaN` throw.
  - `packages/api/src/lib/trade-sql.ts`: `export const postLabelSql = (alias?: string) => …`, built on `column(alias, "number")`, rendering `('#P-' || lpad(<n>::text, greatest(3, length(<n>::text)), '0'))`, with a doc comment naming `postLabel` as its twin and the trap: `lpad(n::text, 3, '0')` cuts 1234 to `123`. In `trade-sql.test.ts`, a test pinning `flat(postLabelSql("tp"))` to `('#P-' || lpad(tp.number::text, greatest(3, length(tp.number::text)), '0'))`.

  Verify `bun test packages/api/src/schemas/trade-post.test.ts packages/api/src/lib/trade-sql.test.ts` passes. Checks pass for `@repo/api`.

- [x] 2.6 Web listings, in `apps/web/src`:
  - `features/user/hooks.ts`: add `useShelfLists()`, returning `useUserLists()` without the lists whose `postOnly` is true, with a one-line doc comment: lists the viewer manages; post-only lists back posts and show only where trading reads them.
  - Switch these to `useShelfLists`: `components/layout/user-menu.tsx:234`, `routes/(container)/list/index.tsx:38`, `features/list/add-to-list-dialog.tsx:174`, `features/discord/discord-format-dialog.tsx:53` (and its prop type at `:185`), `features/chat/attach/attach-objekt-dialog.tsx:66`, `features/compare/compare-dialog.tsx:127`, `features/trade/composer/copy-list-dialog.tsx:47`, and `features/trade/composer/settings.tsx:76` (`hasLists`, which shows Copy a list… only when there is a list to copy).
  - `routes/(container)/list/index.tsx`, the loader: prefetch previews for the same slugs the page reads (lists without `postOnly`), so the prefetched key matches.
  - Leave on `useUserLists`: `features/list/use-list-owned.ts:7`, `features/list/list-view.tsx:83`, `features/offers/offer-picker-grids.tsx:251`, `features/objekt/drawer/market.tsx:95`, `features/market/use-market-compare.ts:20`, `features/market/market-compare-button.tsx:29`, `routes/(container)/trade/for-you.tsx:46`, and every other `features/trade/` caller (`grep -rln useUserLists apps/web/src` lists them; confirm none is missing from either list).

  Checks pass for `web`.

- [x] 2.7 Local proof, with approval for the migration and each local row:
  - apply it: `bun run --filter=@repo/db db:migrate`;
  - read-only: `SELECT user_id, count(*), count(DISTINCT number), min(number), max(number) FROM trade_post GROUP BY user_id HAVING count(*) <> count(DISTINCT number) OR min(number) <> 1 OR max(number) <> count(*)` returns no rows; every `trade_post_number.last` equals its owner's `max(number)`; `SELECT count(*) FROM lists WHERE post_only` is 0; `SELECT '#P-' || lpad(n::text, greatest(3, length(n::text)), '0') FROM (VALUES (1), (42), (1000)) v(n)` gives `#P-001`, `#P-042`, `#P-1000`;
  - in the local app as `localtest1`, make a new post through the composer: its row's `number` is the owner's previous `last` plus 1, and the counter moved;
  - by local SQL, set `post_only = true` on one of `localtest1`'s have lists that is bound and has `profile_slug` null (or null it first and record the old value), then confirm it is gone from: the My lists menu, `/list`, Add to list, Discord format, chat attach, the Compare page, the composer's Copy a list, `GET /api/v1/profiles/<address>/lists` and its previews; and still present in For you's Compare with and the offer picker's give-from. Restore every changed value and confirm by a read-only query;
  - the local drift run (`PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env --env-file=../../.env.local src/script/trade-post-drift.ts` from `apps/worker`) reads 0 on checks 1 to 8.

  Record the results in design.md under "Local proof".

- [x] 2.8 Deploy A, the owner's (done 2026-11-29 except the new-post check; design.md, As built):
  - with the owner's go-ahead, read-only on production before: the drift script reads 0, and `SELECT count(*) FROM trade_post` is close to 1,783;
  - the owner runs the migrate (`docker compose run --build --rm migrate`) in a run without C1, then deploys web. Drizzle applies every pending folder in one transaction, so the two stay apart only by order: C1's folder is committed, built and migrated first, and deploy A's folder is committed after that run; the worker needs no rebuild;
  - with the owner's go-ahead, read-only after: 2.7's numbering query returns no rows, counters equal each owner's maximum, `post_only` is false on every list, the drift script reads 0, and a post made after the deploy holds its owner's next number. Record it under "As built". This is the gate for deploy B.

- [x] 2.9 Docs, last:
  - `packages/db/AGENTS.md`: a short section "Post-only lists and post numbers": `lists.post_only` (a list that backs a post's side, kept out of list listings, `profile_slug` null), `trade_post.number` with `trade_post_number` and trigger `trade_post_number_fill` (every insert, a counter so numbers never return), and that drizzle does not track the trigger: a migration that drops or renames `trade_post.number` or `user_id` drops it and its function first, by hand.
  - `packages/api/docs/lists.md`, Lists: one sentence: a listing of a person's lists for managing them leaves post-only lists out (`heldProfileLists`, `fetchListPreviews`), while `fetchOwnedLists("userId")` keeps them with `postOnly`, since the web plans posts from them.
  - `apps/web/AGENTS.md`, Rules: one line: a surface that lists the viewer's lists to manage them reads `useShelfLists`; trading surfaces read `useUserLists`.

  Verify `bunx oxfmt --check` on the edited files passes.

## 3. Deploy B: the composer without lists (visible)

**Reads first:** design.md decision 6 (6a to 6h), Open Questions 1 to 10, and the deltas under `specs/`. Line numbers are as of `48540fbe`. Server tasks 3.1 to 3.9 come first and ship nothing visible on their own; web tasks 3.10 to 3.16 build on them. A server task's new procedure is on `/rpc` only unless it says otherwise; `/api/v1` changes only in 3.8, additively.

**Locks.** Every new write takes the documented order (`packages/api/docs/trade.md`, Trade posts; `packages/db/AGENTS.md`, Post-only lists and post numbers): `lockPosts` (the person's have, sale and want lists `FOR UPDATE` in id order, then a fresh read), then `trade_post` rows, then `hidden_trade_post` (`writePosts`' moves), then the list deletes. An insert into `trade_post` happens only inside `writePosts`, under `lockTradeLists`, as the number trigger requires. Each task names the locks it takes.

- [x] 3.1 Post-only list writes, in `packages/api`:
  - `src/schemas/trade-post.ts`, `PlanList` (`:166-173`): add `postOnly?: boolean`, with the doc comment "a list the composer made for a post's side". Optional, so the pure tests' fixtures need no change.
  - `src/services/list/shared.ts`, `lockTradeLists` (`:51-67`): select `postOnly: lists.postOnly`, so `planPost` and `savePost` read it from the locked lists.
  - `src/services/list/create.ts`, `NewList` (`:101`): `& { gridColumns?: number | null; postOnly?: boolean; createdAt?: string }`. Neither field is on `createListInputSchema`, so `list.create` and `list.copy` cannot set them.
  - `writeList` (`:152-221`): take an optional third argument `locked?: LockedPosts` and call `lockPosts` only when it is absent (`:159`). Pick no profile slug for a post-only list (`:173-175`: `input.profileAddress && !input.postOnly`). Insert `postOnly: input.postOnly ?? false` and, when given, `createdAt: input.createdAt` (`:177-197`).
  - `src/services/list/edit.ts`, `editList` (`:48-131`): for a post-only list, keep `profileSlug` null (skip `:77-93`) and keep the stored `name` (`name: list.postOnly ? undefined : input.name`). Without the first, saving a bound post-only list fails `lists_post_only_no_profile_slug`.
  - `apps/web/src/features/trade/plan-list.ts` (`:5-18`): map `postOnly: list.postOnly ?? false`, the field `ownListSchema` already carries.

  Verify `bun test packages/api/src/schemas/trade-post.test.ts apps/web/src/features/trade/plan-list.test.ts` passes (add a case to `plan-list.test.ts`: a list without `postOnly` maps to `false`). Checks pass for `@repo/api` and `web`.

- [x] 3.2 Pure modules and tests, in `packages/api`:
  - `src/lib/list-copy.ts`: `export function withoutHeld(rows: CopyRow[], held: { collectionSlug: string | null; objektId: string | null }[]): { rows: CopyRow[]; skipped: number }`. A row with an `objektId` is held when the target holds that `objektId`; a row without one is held when the target holds the collection as a collection entry (`objektId` null). `skipped` counts the rows dropped. In `list-copy.test.ts`, `describe("withoutHeld")`: a copy the target holds is skipped; a collection the target holds by collection is skipped; a collection the target holds only as a copy is kept; the order of the kept rows is the input's; nothing held keeps all with `skipped` 0.
  - new `src/lib/trade-drafts.ts`: `export type DraftRow = { id: number; slug: string; listType: "have" | "sale" | "want"; matchHave: boolean; matchSale: boolean; takesSwaps: boolean; createdAt: string; updatedAt: string; count: number; rules: number; postId: number | null; number: number | null; onTrade: boolean; allPostOnly: boolean }` (one row per post-only list, `postId` its row or null) and `export function notPostedOf(rows: DraftRow[])`, returning items `{ key: string; number: number | null; start: { kind; have; want; sale; alsoPay; alsoSwap }; sides: { role; slug; count; rules }[]; updatedAt: string }`, newest `updatedAt` first:
    - a draft: the rows with `postId` null, grouped by `createdAt`; a group holding two lists of one role splits into one item per such list, each with the group's other roles once (design.md 6b); `key` is the first slug;
    - a post off Trade: the rows of one `postId` with `onTrade` false and `allPostOnly` true, `number` set;
    - `start`: a sale side makes Sell, `alsoSwap` when a want side is there or the sale list `takesSwaps`; a have side makes Swap; a want side alone makes Swap when `matchHave`, else Buy; `alsoPay` is a want side's `matchSale` on a Swap or Sell.

    `trade-drafts.test.ts` covers each bullet, a group of one want list both ways, the split, and that a row in a row on Trade, or in a row holding a shelf list, gives no item.

  - `src/schemas/trade-post.ts`: `export function namedByLabel(name: string, number: number)`, true when `name === postLabel(number)`, with a doc comment naming its use (a side named by its post's label is a post-only side, design.md 6f). In `trade-post.test.ts`: `#P-007` with 7 is true, `#P-7` and `#p-007` with 7 are false, `spares` is false.

  Verify `bun test packages/api/src/lib/list-copy.test.ts packages/api/src/lib/trade-drafts.test.ts packages/api/src/schemas/trade-post.test.ts` passes. Checks pass for `@repo/api`.

- [x] 3.3 `trade.startSide`, in `packages/api`:
  - `src/schemas/trade.ts`, beside `savePostInputSchema` (`:321-332`): `startSideInputSchema = z.object({ role: z.enum(["have", "sale", "want"]), name: z.string().min(1).max(256), profileAddress: addressSchema.nullable().default(null), currency: z.string().max(10).nullable().default(null), hideSerial: z.boolean().default(false), removeOnReceive: z.boolean().default(true), openTo: z.enum(["swaps", "both", "buying"]).default("swaps"), takesSwaps: z.boolean().default(false), with: z.string().min(1).max(12).optional() })`. `name` is the web's localized "New post"; Post replaces it (3.5).
  - new `src/services/trade/side.ts`, `startSide(userId, input)`: `prepareList` first, outside the transaction (`create.ts:107-147`), with `listType: role`, `isProfileBind: role !== "want"`, `profileAddress` null for a want side, `discoverable: false`, `linkedListId: null`, `description: null`, `...flagsOf(openTo)` (`schemas/open-to.ts:31-33`; `writeList` passes them through `resolveOpenTo`), `postOnly: true`. Then one transaction:
    1. `lockPosts(tx, userId)`;
    2. with `with`: read that list's `id` and `created_at` by slug and `user_id`, NOT_FOUND unless it is one of the locked lists; then read the post-only list of `role` with that `created_at` in no row (`NOT EXISTS (SELECT 1 FROM trade_post tp WHERE lists.id IN (tp.lead_list_id, tp.want_list_id))`), and return its slug when there is one (design.md 6b);
    3. `writeList(tx, { ...prepared, input: { ...prepared.input, createdAt } }, locked)`.

    Locks: `lockPosts` only; `writeList`'s `writePosts` call plans no row for an off-Trade list with no partner, so no `trade_post` row is written. `touchList` the new id after commit.

  - `src/routers/trade.ts`: `startSide: authed.input(startSideInputSchema).output(z.object({ slug: z.string() }))`, under the `list-create` budget `list.create` uses (`routers/list-crud.ts:24`: export `limitListWrites` from there, or move it to `services/list/shared.ts`).

  Verify, read-only verified against the dev server on `.env.local` (no row is written until 3.17): a request without a profile for a have side is refused `list_profile_required`, a sale side without a currency `list_currency_required`, and another user's `with` NOT_FOUND. Checks pass for `@repo/api`.

- [x] 3.4 `list.copyInto` and `list.copyIntoPreview`, in `packages/api`:
  - `src/schemas/list.ts`, beside `copyPreviewInputSchema` (`:208-213`): `copyIntoInputSchema = z.object({ slug: z.string(), sourceSlug: z.string() })`; `copyIntoOutputSchema = copyCountsSchema.extend({ skipped: z.number() })` (`:216-220`).
  - `src/services/list/copy.ts`: `planCopyInto(target: List, source: List, userId)`: `planCopy(source, { listType: target.listType, isProfileBind: target.isProfileBind, profileAddress: target.profileAddress }, userId)` (`:35-101`), then `withoutHeld` (3.2) over the target's entries, read beside it in one `Promise.all` (`list_id = target.id`, `rule_id IS NULL`, `collection_slug` and `objekt_id` only). When `carriesRatios`, a row with no ratio takes `source.ratio`, so the source's Ratio for all survives while the target's own stays (design.md 6e). `carried` is the kept rows, `leftOut` the plan's, `skipped` the held ones.
  - same file, `writeCopyInto(target, source, rows)`: one transaction: lock the target list row `FOR NO KEY UPDATE` (as `addRule` does, `services/list/rules/index.ts:127-129`), read the target's held entries under that lock and drop them (`withoutHeld`), insert the rest (`insertCopyRows`), and, for a want list from a want list, `copyRulesIntoTx` (`rules/index.ts`): the source's rules whose definition the target does not hold, refused `list_rule_limit` when the target's and those would pass 20. A missing target row is NOT_FOUND; every statement runs in sequence on `tx`. Locks: that one list row; no `lockPosts`, since it writes no pairing, Trade state or row. `touchList([target.id])` after commit.
  - `src/routers/list-crud.ts`: `copyInto` (authed, refuses `slug === sourceSlug` as `list_copy_same`, `limitListWrites`, `findHeldList` for the target, since a bound side's entries need its owner to hold the address, and `findOwnedList` for the source, both in one `Promise.allSettled` rethrown in that order) and `copyIntoPreview` (authed, no budget, as `copyPreview` at `:90-104`).

  Verify `bun test packages/api/src/lib/list-copy.test.ts` passes, and read-only verified: a `copyIntoPreview` of one of `localtest1`'s lists into another returns counts with `skipped`. Checks pass for `@repo/api`.

- [x] 3.5 `trade.savePost` names, describes and trims the post, in `packages/api`:
  - `src/schemas/trade.ts`, `savePostInputSchema` (`:322-332`): add `description: listDescriptionSchema.optional()` (`schemas/list.ts`, which runs `normalizeUserText`). An open tab sends none, and none keeps the stored text.
  - `src/services/trade/post.ts`, `savePost` (`:27-75`), after `writePosts` and in its transaction, in this order:
    1. the label: `UPDATE lists l SET name = <postLabelSql("tp")> FROM trade_post tp WHERE tp.user_id = $user AND l.post_only AND l.id = ANY($onIds) AND l.id IN (tp.lead_list_id, tp.want_list_id) AND l.name IS DISTINCT FROM <postLabelSql("tp")>`, with `$onIds` the ids of `plan.on`;
    2. the description, when sent: on `plan.lead` when that locked list is `postOnly`, and null on the row's other post-only list;
    3. the drops: the ids in `plan.off` whose locked list is `postOnly`, when any: `lockPosts` again for a fresh read (it waits on nothing: the transaction holds those locks), `writePosts(tx, userId, fresh, { removed: ids })`, then `DELETE FROM lists WHERE id = ANY(ids)`. Their ids leave `touched`; the second `writePosts`' result joins it.

    Locks: the lists are already `FOR UPDATE` from the first `lockPosts`; rows then hides through `writePosts`; then the delete. Same order as `deleteList` (`services/list/edit.ts:137-156`).

  - Add a model case to `lib/trade-post-rows.test.ts` (pure): a Swap row whose want list an edit drops, then that list `removed` by a second plan over the first plan's rows, leaves one row holding the have list alone and moves no hide.

  Verify `bun test packages/api/src/lib/trade-post-rows.test.ts packages/api/src/lib/trade-post-rows.model.test.ts` passes, and read-only verified: the rendered label SQL, printed through drizzle's `toSQL`, matches `trade-sql.test.ts`'s pinned `postLabelSql`. Checks pass for `@repo/api`.

- [x] 3.6 `trade.deletePost`, in `packages/api`:
  - `src/schemas/trade.ts`: add `"trade_post_not_post_only"` to `TRADE_POST_REFUSALS` (`:360-366`), and `deletePostInputSchema = z.object({ slug: z.string().min(1) })` with the doc comment "any post-only list of the post, or of the post not yet posted".
  - `src/services/trade/post.ts`: its English line in `REFUSAL_MESSAGE` (`:18-24`): "Delete post is for posts made without lists". `deletePost(userId, slug)`: one transaction: `lockPosts`; the list by slug among the locked lists, NOT_FOUND unless found and `postOnly`; its row (`postRowOf(locked.current.rows, id)`, else the row it is the want list of); in a row, the ids are the row's lead and want list, refused `trade_post_not_post_only` when one of the locked lists is not `postOnly`; in no row, the post-only lists of the same `created_at` in no row (read under the lock, as 3.3 step 2). Then `writePosts(tx, userId, locked, { removed: ids })` and the delete. After commit, `touchList` what `writePosts` returned, else `bumpTradeVersions([userId])`, as `deleteList` does (`edit.ts:153-155`). Locks: as `deleteList`.
  - `src/routers/trade.ts`: `deletePost: authed.input(deletePostInputSchema)`, under `limitPostWrites` (`:79`).

  Verify read-only: a `deletePost` request for one of `localtest1`'s shelf lists is refused NOT_FOUND before any write (`postOnly` false). Checks pass for `@repo/api`.

- [x] 3.7 `trade.myDrafts`, in `packages/api`:
  - new `src/services/trade/feed/drafts.ts`, `fetchMyDrafts(userId)`: one statement over `lists l LEFT JOIN trade_post tp ON l.id IN (tp.lead_list_id, tp.want_list_id)` where `l.user_id = $user AND l.post_only`, naming the columns `DraftRow` needs (3.2): `count` and `rules` as correlated counts of `list_entries` with `rule_id IS NULL` and of `list_rule`; `onTrade` as `tp.lead_on_trade OR tp.want_on_trade`; `allPostOnly` as `NOT EXISTS` a list of that row with `post_only` false. Return `notPostedOf(rows)`.
  - `src/routers/trade.ts`: `myDrafts: authed.handler(...)`, beside `myPosts` (`:137`); `/rpc` only.

  Verify read-only on `.env.local`: `myDrafts` for `localtest1` returns `[]` (no post-only list exists yet). Checks pass for `@repo/api`.

- [x] 3.8 `number` on posts, in `packages/api`:
  - `src/services/trade/feed/entries.ts`, `fetchPostRows` (`:71-74`): select `{ ...postRowColumns, number: tradePost.number }` and return `Map<number, PostRow & { number: number }>`; `PostRow` and `postRowColumns` stay as they are, so `recount` and the pure tests are untouched.
  - `src/schemas/trade.ts`, `feedPostSchema` (`:222-254`): `number: z.number().int().meta({ description: "The owner's running post number, shown as the label `#P-001`; never reused by that owner" })`. `src/services/trade/feed/posts.ts` (`:181-200`): `number: rowById.get(post.anchor.postId)!.number`.
  - `src/services/trade/feed/mine.ts`, `fetchMyPosts` (`:53-78`): `number` from the row, and `postOnly` on each of `lists` (add `postOnly: lists.postOnly` to the `feedListColumns` select there, not to `feedListColumns` itself). `trade.myPosts` has no `/api/v1` route.
  - `src/schemas/chat.ts`, `postCardViewSchema.post` (`:302-325`): `number: z.number().int().nullable().default(null)`, defaulted like `handle`, so a view from the build before parses. `src/services/trade/feed/post-cards.ts` (`:209-245`): `number` from the row the card names.
  - No cache stores a post's shape: `trade:post:4` holds entries, the rankings hold people. Confirm with `grep -rn "getCache\|setCache" packages/api/src/services/trade` before shipping, and bump a key only if one does.

  Verify with the dev server: `/api/v1/spec.json` documents `number` on `posts` items of `/trade/people`; `GET /api/v1/trade/people` (read-only, local data) carries `number` on every post; `GET /api/v1/profiles/<address>/lists` still has no `postOnly` or `number`. Checks pass for `@repo/api`.

- [x] 3.9 The list page's read, in `apps/web` and `packages/api`:
  - `packages/api/src/services/list/read.ts`, `fetchListForViewer` (`:166-174`): return `postOnly: row.postOnly` beside `messageable`. `toPublicList` and `fetchList` stay as they are, so `GET /api/v1/lists/{slug}` gains nothing.
  - new `apps/web/src/features/trade/post-only-target.ts`, pure: `postOnlyTarget(list: { slug; postOnly; discoverable; profileAddress; linkedList; tradeHandle }, own: PlanList[] | null)`: null unless `postOnly`; the owner (`own` holds the slug) gets `{ to: "/trade/new", search: composerSearch(start) }` when `startForList(own, slug).replaces` is set, else `{ to: "/trade" }`; anyone else gets `tradePostLink(list)` (`features/list/list-link.ts:40-51`) while `discoverable`, else `"not-found"`. `post-only-target.test.ts` covers the four outcomes and a shelf list (null).
  - `apps/web/src/routes/(container)/list/$slug.tsx`, the loader (`:19-46`): after `await read`, read `currentUserOptions` (`staleTime: "static"`, null when signed out) and act on `postOnlyTarget`: `throw redirect(...)`, or `throw notFound()`.

  Verify `bun test apps/web/src/features/trade/post-only-target.test.ts` passes. Checks pass for `@repo/api` and `web`.

- [x] 3.10 Web actions, queries and refusals, in `apps/web/src`:
  - `features/trade/actions.ts`: `useStartSide()` (`orpc.trade.startSide`, `onSuccess` awaits `usePostInvalidation()` (`:256-266`), so the viewer's lists hold the new slug before the caller sets it, as `useCreateList` awaits its invalidation, `features/list/actions.ts:72-90`; `onError` toasts `refusalText`); `useCopyInto()` (`orpc.list.copyInto`, toasts the counts, invalidates the target's entries, `orpc.list.key()` and `orpc.trade.key()`); `useDeletePost()` (`orpc.trade.deletePost`, toast, `usePostInvalidation`). Each takes its per-call callbacks in `mutate`, as `useSavePost` callers do.
  - `features/trade/queries.ts`: `myDraftsOptions()` beside `myPostsOptions` (`:46`), keyed by `orpc.trade.myDrafts`, so every post and list write refetches it.
  - `features/trade/browse-loader.ts` (`:43-47`): start `myDraftsOptions` beside `myPostsOptions` in the same `Promise.all`, signed in and on Browse only.
  - `lib/refusal.ts`: a case for `trade_post_not_post_only`.

  Checks pass for `web`.

- [x] 3.11 The composer's settings column and start, in `apps/web/src/features/trade/`:
  - `composer/link.ts`, `resolveStart` (`:58-77`): `own` keeps a slug only for a list of that type whose `postOnly` is true, or a list of the post `edit` names (design.md 6h). `link.test.ts`: a shelf slug without `edit` resolves to null on its slot; a post-only slug resolves; an `edit` start keeps its lists.
  - `composer-choice.ts`: `startedDrops(prev: Choice, next: Choice)`, the roles whose slug `next` drops (for the confirm, 3.12). `composer-choice.test.ts`: Swap with both sides to Buy drops have; Sell with swaps to Also swap off drops want; a kind change with no slug drops nothing.
  - `composer/settings.tsx`: remove `ListSelect` (`:272-412`), `NEW`, `COPY`, `NEW_LIST_LABEL`, the `CreateListDialog` and `ComposerCopyDialog` mounts (`:187-209`) and `pick`. Each side renders `SideSettings` (new `composer/side-settings.tsx`): on a have or sale side the profile, a `Select` of `useUserProfiles()` (default first) only with several and plain text once the side's slug is set; Hide serials; on a sale side the currency (required before a start) and the existing Also open to swaps; on a want side Remove objekts I get in a trade. Unstarted, the values live in page state (`SideDraft` per role) and go to `startSide`; started, a change saves through `useEditList` with `toEditInput(slug, { ...toDraft(stored), <field> })`, as `ListRatioControl` saves (`composer/preview-entries.tsx:48-79`). A side of an existing post (its list not post-only) shows the list's name instead of settings. `UnpairPrompt` stays, without "Pick another list" (spec: Unpair in the composer). Without a linked profile, a have or sale side shows the note and link of `:394-403`.
  - A Description field (`Textarea`, `listDescriptionSchema`'s limit) after the sides, shown unless the post is an existing post; page state seeded from the lead's stored description on Edit post, sent as `description` with Post (3.5).
  - Remove what only the dropdown used: `pickList`, and `rowBlock` callers in the composer (`rowBlock` itself stays for `planPost`'s users; `bun run knip` lists what is left unused).

  Verify `bun test apps/web/src/features/trade/composer/link.test.ts apps/web/src/features/trade/composer-choice.test.ts` passes. Checks pass for `web`.

- [x] 3.12 The composer's preview, page and dialogs, in `apps/web/src/features/trade/composer/`:
  - `preview.tsx`: `EmptySide` (`:219-226`) becomes an unstarted side: the Add objekts tile, Copy from a list… and, on want, Add rule, each disabled with the reason while the side cannot start (no profile; no currency). Each calls `onStart(role, then)`: `useStartSide().mutate({ role, name: m.trade_draft_list_name(), ...sideDraft, openTo, takesSwaps, with })`, with `with` the first started slug of the choice, else on Edit post `start.replaces`; on success the page sets `choice[role]` and runs `then(slug)`, which opens the same sheet or dialog the started side opens. A button stays `loading` while its start is in flight.
  - `PickedSide` (`:228-398`): for a post-only list (`PlanList.postOnly`), the heading reads the role and count with no name, no Edit list pencil (`:274-284`) and no `EditListDialog` (`:387-393`); its sheets take the role's label as their name. A list of an existing post keeps today's heading and pencil.
  - new `copy-into-dialog.tsx`, replacing `copy-list-dialog.tsx`: Copy from, a select of `useShelfLists()` with each list's type (`ListLabel`), then the counts from `list.copyIntoPreview` ("Adds 12 · Leaves out 3 · Already there 2"), then Copy (`useCopyInto`). `m.common_modal_cancel()` dismisses. Its `finalFocus` is the control that opened it.
  - `page.tsx` (`:35-210`): `withoutGone` (`composer-choice.ts:76-84`) runs as today, with a new notice text for a deleted side; the kind change and Also swap off run `startedDrops`: a dropped side with a slug and objekts or rules asks first (`AlertDialog`, "Remove Has?", its counts; Remove, Cancel), then `list.delete` the slug at once when it is in no row (not one of `start`'s slugs on Edit post), else leaves it for Save to delete (3.5). Delete post sits beside Take off Trade (`:108-125`) when every list of the edited post is post-only: an `AlertDialog`, then `useDeletePost`, then `leave(null)`. On a post not yet posted the leave dialog's description is the draft wording (`m.trade_composer_discard_desc_draft()`), else today's.
  - `ComposerCopyDialog`, `CreateListDialog`'s `lockType` and `onCreated` lose their composer callers: remove the ones `bun run knip` reports unused.

  Verify with the dev server on `.env.local` and the `browser-use` CLI (rules at the top), signed in as `localtest1`, writing nothing: `/trade/new` shows the kind segment, a Swap's two unstarted sides with Add objekts, Copy from a list… and Add rule (want), the settings column without a dropdown, and the Description field; the request Add objekts would send is `trade.startSide` with the side's settings (read it from the network panel and cancel before it leaves; record "read-only verified"). Checks pass for `web`.

- [x] 3.13 Your posts, in `apps/web/src/features/trade/my-posts.tsx`:
  - each entry (`MyPostRow`, `:236-296`): after the kind, the label (`postLabel(post.number)`, `font-mono`); each list with its role, its name and link (`:270-282`) only when the list is not `postOnly`.
  - the menu (`:297-337`): Delete post, with its `AlertDialog`, when every list is `postOnly`.
  - Not on Trade: under the posts, from `myDraftsOptions`, one row per item: "Not posted yet" (or the label and "Off Trade"), each side's role and count ("Has 3", "Wants 2 rules"), and Continue (Post again for one with a number), which calls `onCompose(item.start)` through `useOpenComposer`, and Delete post. The empty state (`:63-84`) keeps New post and lists these under it.
  - the posts summary (`my-posts-summary.ts`) counts posts on Trade only; its test is unchanged.

  Checks pass for `web`.

- [x] 3.14 Labels on Trade posts and chat cards, in `apps/web/src/features/`:
  - `trade/post-types.ts` and the feed's mapping: carry `number` on a post.
  - `trade/post-block.tsx`: the label after the tags in the lead (`:120`, passed to the first strip at `:309`); for a post whose anchor is `namedByLabel`, the menu's name (`:336`) reads the label and Show all (`:251`) "Show all: {role}" (`m.trade_post_show_all_role`).
  - `trade/post-side-strip.tsx`: for a side whose `list.name` is `namedByLabel(name, post.number)`, the label (`:61-74`) is the role and count with no link and no name, and "of N" (`:148-160`) opens the side's sheet (`onShowAll`) in place of the list page. `trade/post-side.tsx`, `EmptySide` (`:252-279`): plain text for such a side. `trade/side-items-sheet.tsx`: the title (`:213`) reads the role and the label, and its Open list button (`:268`) is left out.
  - `chat/thread/post-card-message.tsx` (`:42-49`): the label after the title when `post.number` is not null.

  Verify with the dev server, read-only: `/trade` shows each existing post's label after its tags and its strips as before. Checks pass for `web`.

- [x] 3.15 List pages and the links into them, in `apps/web/src/features/`:
  - `list/create-list-dialog.tsx`: drop the Post it screen (`:59`, `:75-97`, the `setCreated` branch `:108-129`): a created list closes the dialog with the success toast, as a general list does.
  - `trade/trade-line.tsx` (`:85-97`): Edit post only for `in_post`; no button otherwise. `trade-line-parts.ts`, `lineHint`: every hint of a list in no post reads the copy-into-a-post wording (`m.trade_line_copy_hint()`, keeping the `needs_profile` one); `trade-line-parts.test.ts` follows. `list/edit-list-dialog.tsx` (`:170-180`) keeps the line.
  - `trade/near-note.tsx` (`:52-56`): when `startForList(planLists, mine.slug).replaces` is null, the fix links to `getListLinkOption(mine)` in place of `onCompose`; `near-fix.ts` is unchanged.
  - Check, and record in the review, that each link into a list page reaches the post or Edit post through 3.9's redirect for a post-only list: Market's View list (`objekt/drawer/market-row.tsx:149, 162`), chat objekt cards (`chat/thread/objekt-card-message.tsx:53`), the chat post card's Open for its owner (`chat/thread/post-card-message.tsx:96`), Matched with your lists (`trade/matched-lists.tsx:64, 92`), Compare with's empty state (`trade/no-matches.tsx:80`) and the report console (`moderation/console/report-post.tsx:103`). Want alerts open For you with the list (`notifications/notification-items.tsx:275-276`), not a list page, and need nothing.

  Verify `bun test apps/web/src/features/trade/trade-line-parts.test.ts apps/web/src/features/trade/near-fix.test.ts` passes. Checks pass for `web`.

- [x] 3.16 Strings, in `apps/web/messages/{en,ko,ja}.json`: every key 3.10 to 3.15 adds is in all three, worded per `better-writing`, ko in 합니다체 for statements (confirm titles "~할까요?"), ja polite with a full-width ？ on questions and 。 exactly where en ends with a period. At least: `api_errors_trade_post_not_post_only`; `trade_draft_list_name` ("New post"); the side settings' labels and hints (reuse `list_create_currency_label` and the list form's Hide serials and Remove on receive labels where the wording fits); `trade_composer_side_start_hint` (no profile, no currency), `trade_composer_copy_into` and its dialog's title, description and counts; `trade_composer_description_label`; `trade_composer_drop_side_title`, `_desc`, `_confirm`; `trade_composer_side_gone`; `trade_composer_discard_desc_draft`; `trade_delete_post`, `_title`, `_desc`, `_success`, `_error`; `trade_my_posts_not_on_trade`, `trade_my_posts_not_posted`, `trade_my_posts_continue`, `trade_my_posts_post_again`; `trade_post_show_all_role`; `trade_line_copy_hint`. The label `#P-001` is the same in every locale and is no message. The Discord text and the CSV export stay English and are not touched.

  Verify `bun run paraglide:compile` from `apps/web` passes and the three files hold the same keys (`jq -S 'keys' apps/web/messages/en.json` equals ko's and ja's). Checks pass for `web`.

- [x] 3.17 Local proof, with the owner's approval for each local row (every write below makes one); `.env.local` only, as `localtest1`, browser checks through `browser-use` under the rules at the top:
  - `bun run check` and `bun run build --filter=web` pass.
  - Before: read-only, the counts of `lists`, `trade_post` and `list_entries` for `localtest1`, and `trade_post_number.last` for them.
  - New post, Swap: Add objekts on Has makes one post-only list (`post_only`, `profile_slug` null, `name` "New post"); Copy from a list… on Wants copies a want list with a rule, showing the counts first, and the rule and its entries arrive; adding the same collection again is skipped. Leave: Your posts lists it as Not posted yet with both sides; `/list`, the My lists menu and `GET /api/v1/profiles/<address>/lists` show neither list. Both lists share one `created_at`.
  - Continue, write a description, Post: one row, `number` = the old `last` + 1, both lists named its label, the description on the lead only, the drift script reads 0 (`PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env --env-file=../../.env.local src/script/trade-post-drift.ts` from `apps/worker`).
  - Edit post: set Hide serials on Has (saved at once, `profile_slug` still null), switch to Buy, confirm, Save: the Has list is deleted, the row holds the want list alone, its `number` unchanged.
  - Take off Trade: Your posts lists it under Not on Trade with its label; Post again brings it back with the same row and number.
  - `/list/<want slug>`: as `localtest1`, Edit post; signed out, in an isolated browser context, the post page; after Take off Trade, signed out, not found.
  - Sell: a currency is asked before Add objekts; posting gives WTS, the sale list on Market. Buy: one want side, Buying only.
  - Kind change on a draft holding objekts asks, and Remove deletes the list at once; the same on a Continued draft leaves no draft behind.
  - Edit post switching Swap to Buy and saving keeps the description.
  - An existing post of `localtest1` shows its label beside its name on `/trade`, in Your posts and on a chat post card; its Edit post has no dropdown and no Delete post.
  - Delete post on each proof post and draft: the lists, rows and entries are gone, and `trade_post_number.last` keeps its value.
  - An old link `/trade/new?kind=swap&have=<a shelf slug>` opens Swap with Has empty.
  - After: read-only, the counts equal the "before" ones but `trade_post_number.last`, which keeps the numbers taken.

  Record the results in design.md under "Local proof (deploy B)". Done 2026-11-30: all pass after the burned-number fix; the chat post card was not run.

- [ ] 3.18 Deploy B, the owner's:
  - with the owner's go-ahead, read-only on production before: the drift script reads 0; `SELECT count(*) FROM lists WHERE post_only` is 0.
  - the owner deploys web (no migration, no worker rebuild), then makes a Swap post (Has by Add objekts, Wants by Copy from a list… of a want list with a rule), a Sell post and a Buy post, and leaves nothing as a draft.
  - with the owner's go-ahead, read-only after: each of the three rows' lists are `post_only`, named `'#P-' || lpad(number::text, greatest(3, length(number::text)), '0')` of their row, with `profile_slug` null; the owner's `trade_post_number.last` equals their highest `number`; `SELECT count(*) FROM lists l WHERE post_only AND NOT EXISTS (SELECT 1 FROM trade_post tp WHERE l.id IN (tp.lead_list_id, tp.want_list_id))` is 0; the drift script reads 0; `GET /api/v1/trade/people?person=<owner id>` carries `number` on each post; `GET /api/v1/profiles/<address>/lists` lists none of the three posts' lists; `/list/<a post-only slug>` signed out opens the post page. Record it under "As built". This is the gate for archiving the change.

- [x] 3.19 Docs, last:
  - `packages/api/docs/trade.md`, Trade posts: `trade.startSide` (one post-only list per side, `with` and the `created_at` group, the idempotent return), what `savePost` does after `writePosts` (label, description, drops), `trade.deletePost` and its refusal, and `trade.myDrafts`; each with its locks.
  - `packages/api/docs/lists.md`, Lists: `writeList`'s `postOnly`, `createdAt` and `locked`; `list.edit` keeps a post-only list's name and null profile slug; `list.copyInto` and its preview (adds, never replaces; `withoutHeld`; rules within the limit; the one-row lock).
  - `packages/db/AGENTS.md`, Post-only lists and post numbers: a draft is post-only lists in no row sharing one `created_at`, which only `startSide` copies and nothing updates; Post writes the label into their `name`.
  - `apps/web/docs/trade.md`, Post composer: rewrite the paragraph for sides without lists (start, settings, Copy from a list, description, drops, Delete post, the draft wording) and keep the parts that stand (Add objekts, All objekts, focus, `useBlocker`, `returnAfter`, unshown entries).
  - `apps/web/AGENTS.md`, Rules: one line: a post-only side is told by `namedByLabel`, and links into a post-only list's page go through `/list/$slug`'s redirect.

  Verify `bunx oxfmt --check` on the edited files passes.

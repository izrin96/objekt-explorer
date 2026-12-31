# Tasks

- [x] 1 Leave Doubles, and what arrives with them, out of the spin pairing. Verify: tests for a Double after a broken spin, beside a real result, and bought together with a First.
- [x] 2 Split a transaction's locks into grids and pair them with Specials by the smallest gaps. Verify: tests for a Special 72 seconds late, one from a spin beside a grid, several grids in one transaction (same answers, mixed, a copy missing, a copy minted later), and every older grid scenario unchanged.
- [x] 3 Read the receipt of a First or Double nothing explains. Verify: tests for bought late, too late and too early, spun late, a spin already used, no spin, and an unread receipt; the decoder agrees with a separate reader on 10,097 mints of the sale.
- [x] 4 Replay the missed cases before and after. Verify: the 14 Firsts, the Double, the late spin and the 7 Specials are marked, and spans of 1, 5 and 30 minutes decide alike.
- [x] 5 Update `apps/worker/AGENTS.md` (Reprints, Want alerts) and `docs/objekts.md`. Verify: `bun run check` and the worker build pass.

## Workflow follow-up

- Done 2026-12-31: the rule over production's first 80 hours of the sale, read-only, against the marks stored. Of 79,087 objekts, 24 gain a mark and none lose one: the 23 missed, and token 32860054, a Special to which the old rule gave a later grid's lock. Spans of 5 and of 30 minutes give the same marks. 3 marks keep their version and change only their source.
- After the deploy, the marks already missed need a second pass. With the owner's yes, delete the Redis key `worker:reprints:cursor:triples+artms` by hand; the job starts again from the opening.
  - Estimated cost: about 4,500 RPC calls for the first 80 hours and 6,500 for the whole sale, nearly all for lock times, and about 20 receipts. At 25 calls a second that is 3 to 5 minutes of work, so two or three runs, 10 to 15 minutes.
  - Until it catches up, new mints get no mark, and the site can show a reprint minted just before or during the pass as an Original for some minutes. After the sale fewer people see that.
- The owner confirms the 7 days for a late purchase (`PAID_DELIVERY_MS`).

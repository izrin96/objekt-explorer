# Tasks

- [x] 1 Leave Doubles, and what arrives with them, out of the spin pairing. Verify: tests for a Double after a broken spin, beside a real result, and bought together with a First.
- [x] 2 Split a transaction's locks into grids and pair them with Specials by the smallest gaps. Verify: tests for a Special 72 seconds late, one from a spin beside a grid, several grids in one transaction (same answers, mixed, a copy missing, a copy minted later), and every older grid scenario unchanged.
- [x] 3 Read the receipt of a First or Double nothing explains. Verify: tests for bought late, too late and too early, spun late, a spin already used, no spin, and an unread receipt; the decoder agrees with a separate reader on 10,097 mints of the sale.
- [x] 4 Replay the missed cases before and after. Verify: the 14 Firsts, the Double, the late spin and the 7 Specials are marked, and spans of 1, 5 and 30 minutes decide alike.
- [x] 5 Update `apps/worker/AGENTS.md` (Reprints, Want alerts) and `docs/objekts.md`. Verify: `bun run check` and the worker build pass.

## Workflow follow-up

- Done 2026-12-31: the rule over production's first 80 hours of the sale, read-only, against the marks stored. Of 79,087 objekts, 24 gain a mark and none lose one: the 23 missed, and token 32860054, a Special to which the old rule gave a later grid's lock. Spans of 5 and of 30 minutes give the same marks. 3 marks keep their version and change only their source.
- Done 2027-01-01, 16:19 to 16:26 UTC, with the owner's yes: the second pass for the marks already missed, by deleting the Redis key `worker:reprints:cursor:triples+artms`. All 24 are written and none was lost: 91,199 reprints among the mints up to 15:01:34 UTC, as the rule gives.
  - Estimated cost: about 4,500 RPC calls for the first 80 hours and 6,500 for the whole sale, nearly all for lock times, and about 20 receipts. At 25 calls a second that is 3 to 5 minutes of work, so two or three runs, 10 to 15 minutes.
  - Until it catches up, new mints get no mark, and the site can show a reprint minted just before or during the pass as an Original for some minutes. After the sale fewer people see that.
- Done 2027-01-02: the owner keeps the 7 days for a late purchase (`PAID_DELIVERY_MS`). Up to 18:05 UTC on 2027-01-01 no purchase had come after the sale closed; the latest known came 11 hours after its own season's day.
- Left as they are: 3 marks of the sale's 94,695 mints that the rule gets wrong. A spin's result came 11 minutes after its spin, on its season's day, and counts as bought (33020008, and 33020074 spun from it); another came 86 minutes after a spin of a reprint and has no mark (33067632).

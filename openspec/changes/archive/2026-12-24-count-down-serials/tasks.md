# Tasks

## 1. The rule (apps/worker/src/lib)

- [x] 1.1 In `serial-math.ts`, number an objekt between two anchors that count down from the lower one, before the nearest-anchor rule in `computeOfflineSerials`. Add tests to `serial-math.test.ts` for the four scenarios of the delta, one for two manual anchors that count down, and one showing that v1 serials themselves never move. Lint, typecheck and build for `worker` pass.

## 2. Production

- [x] 2.1 Read-only, compare old and new numbering for every offline collection with ranges, with the worker's `COSMO_OBJEKT_WRITES`. Verify: exactly these 13 serials move, no serial repeats that did not before, and conflicts and shifts are unchanged. Explain anything else before the deploy.

  | Collection | Token | Shown | New |
  |---|---|---|---|
  | `atom01-chaeyeon-101a` | 96966 | 938 | 928 |
  | `atom01-chaeyeon-107a` | 123877 | 3819 | 3817 |
  | `atom01-chaeyeon-108a` | 124268 | 224 | 226 |
  | `atom01-hyerin-101a` | 33519 | 1463 | 1461 |
  | `atom01-hyerin-102a` | 39874 | 3804 | 3806 |
  | `atom01-hyerin-103a` | 41156 | 1126 | 1124 |
  | `atom01-hyerin-105a` | 51973 | 3905 | 3907 |
  | `atom01-hyerin-108a` | 62646 | 2636 | 2634 |
  | `atom01-jiwoo-105a` | 82880 | 2803 | 2807 |
  | `atom01-seoyeon-103a` | 10070 | 2001 | 2003 |
  | `atom01-seoyeon-106a` | 22408 | 2367 | 2365 |
  | `atom01-yooyeon-103a` | 136844 | 753 | 757 |
  | `atom01-yooyeon-107a` | 155280 | 3225 | 3221 |

  Run 2026-12-24 against `main` at `3383bf04`: 3,020 collections, 2,469,672 objekts, exactly the 13 above move. Repeated serials go from 8 to 2 (`atom01-hyerin-105a`, `atom01-jiwoo-108a`). Conflicts 0 and shifts 4, before and after.

- [x] 2.2 After the owner deploys the worker, dry-run `script/renumber-serials.ts` on the 13 collections, then run it with `--apply` once the owner approves that write. Verify: the 13 serials read back as listed, and a second dry run plans no change. On 2026-12-24, before the change, a dry run of the 13 planned none.
  Done 2026-12-24 on worker `fb4e5d4c`, with the owner's approval: the 13 serials read back as listed, nothing else in the 13 collections changed, and a second dry run planned no change.

## 3. Documentation

- [x] 3.1 In `apps/worker/docs/offline-serials.md`, say that Atom01 counts down in places, what the rule covers, and that a run's edge is still a guess. Check `apps/worker/AGENTS.md` and state whether it changed. Verify: `bun run check` passes.
  `apps/worker/AGENTS.md` did not change: it points to `docs/offline-serials.md`, which holds the rule.

## Workflow follow-up

- `/openspec-archive-change count-down-serials` once 2.2 is done.

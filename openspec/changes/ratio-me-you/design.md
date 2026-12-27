# Design

## Context

See proposal.md for the motivation. `ratioText` (`features/list/ratio-text.ts`) gives "1:2" on a have side and "2:1" on a want side, so both already read me:you. `RatioPicker` draws every set of choices. `ListRatioControl` (`trade/composer/preview-entries.tsx`) draws the composer's button.

## Goals / Non-Goals

**Goals:** an owner setting a ratio sees whose number comes first.

**Non-Goals:** a new way to write, store or match a ratio.

## Decisions

### 1. Keep the ratio and name its order

The first plan replaced "1:2" with "asks 2" and "gives 2". The owner preferred the ratio after seeing a mockup (2026-12-27):

- Traders write ratios themselves: 119 posts have one in their text, such as "3:1 me:you".
- The words take 33 to 38 px of a 40 px tile, against 17 px for "1:2", and would push the count of copies to another corner.
- "asks 2" does not say who asks.

The question was which side comes first, so the answer is the order, in the traders' own words.

### 2. "me:you" only where the owner sets a ratio

There, "me" is the reader. On Trade "me" would be the poster while the reader is someone else, so the chips carry nothing.

It sits in muted text: after the label in `RatioPicker`, and after the ratio in the button. The button leaves it out at 1:1, which reads the same from both sides. The picker always shows it, since that is where the choice is made.

Screen readers skip it: it is `aria-hidden` in the picker, and the button's `aria-label` replaces its content. Each ratio choice, and the button, already has the meaning in its name: "1:2, you ask 2 for this". "Same as list, 1:2" has only the number, as today; the line under the label says what it counts.

### 3. No warning about two ratios yet

Have at 1:2 and Want at 2:1 contradict each other, and 18 posts have both. A message in the composer was planned and shown in the mockup, then left out (owner, 2026-12-27):

- We don't know what those 18 owners meant. Some may mean "2 for 1, either way", and the message would call them wrong.
- "me:you" may be enough to stop people from filling in both sides by mistake.
- A ratio is shown, never enforced (owner, 2026-12-24), so a contradiction does little harm.

Two weeks after the deploy, count the posts made since then that set both sides. If it is still about 1 in 4 of the have-led posts that use "Ratio for all", plan the message as its own change. The wording from the mockup: "Your two ratios disagree. You ask 2 for one of yours, but give 2 for one of theirs. Set one of them to 1:1." under Want, and "Disagrees with Want" under Have.

### 4. String

| Key | en | ko | ja |
|---|---|---|---|
| `ratio_me_you` | me:you | 나:상대 | 自分:相手 |

## Risks / Trade-offs

- [A visitor on a phone still sees a bare "1:2" on Trade] → accepted: the offer page says it in words, "They ask 2 for this."
- [Agent-written ko and ja] → a native reader checks the string.
- [A post can still contradict itself] → accepted until the count in Decision 3.

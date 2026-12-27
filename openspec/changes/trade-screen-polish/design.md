# Design

## Context

The capitals come from the CSS class `uppercase` over strings already in normal case, so no string changes for them. ko and ja look the same before and after.

## Decisions

- **Drop `uppercase` at the source, and with it each `normal-case`** that undid it for a name or a chip inside a label.
- **Two short requirements say how labels are written**, in place of rewriting HAVE, WANT and SALE in about 30 scenarios. Several of those sit in requirements that unarchived changes also modify.
- **Reset is the last child of the filter row.** Every control is then in the order it is drawn, so the row's `order-*` classes go.
- **The payer's line on Their turn moves from the card's body to its payment line**, which is the one drawn in the main text colour. The words stay.
- **History, which shows no count, shows 0 when it is empty**, since the sentence that said so is gone.

## Risks / Trade-offs

- [The space under the post types is empty until one is picked] → it keeps its height, so nothing moves on the first pick.

# Registry components

Every file here is a vendored copy of a cnippet registry item (`@cnippet` in `apps/web/components.json`), kept verbatim so an update is an overwrite. Restyle at the call site or through the tokens in `src/styles/app.css`. The few local edits are asserted by the ui local-edits test, which carries each one's reason.

## Updating

From `apps/web`: `bunx shadcn@latest add @cnippet/<name> --overwrite`, then `bunx oxfmt src/components/ui`, re-apply the local edits the test reports, and run lint, typecheck and build for `web`.

Drift check before overwriting: fetch `https://ui.cnippet.dev/r/<name>.json` with a browser user agent (the registry returns 403 to others), rewrite `@/registry/default/{ui,lib,hooks}/` to `@/components/ui/`, `@/lib/`, `@/hooks/`, format with the repo's oxfmt config, and diff.

## Variants

cnippet ships usage examples, `v-<component>-<n>.tsx` under [`apps/v2/registry/default/variants`](https://github.com/cnippet-dev/ui-cnippet/tree/main/apps/v2/registry/default/variants), each fetchable as `https://ui.cnippet.dev/r/v-empty-1.json`. Before composing a new pattern or a `components/shared` wrapper, read the variants of the primitives involved and build from the closest one.

- A variant lands in `features/*` or `components/shared/*`.
- Drift-check each primitive a variant imports first, since variants track the latest primitives.
- Take a variant's structure; leave its colour and decorative motion.

## Traps

- **Tables.** A static table is `table` inside an outer `bg-card rounded-lg border overflow-hidden` box carrying `data-overflow-ok`, since `Table` wraps itself in a scroll container that takes no props. A windowed table is `components/shared/data-table` with ARIA table roles, because `virtua` cannot window `<tr>`s. The objekt drawer's tables keep a raw `<table>` in a focusable `role="region"` scroller, so the arrow keys keep scrolling it.
- **frame** backs the Trade feed's rows. Moving the hand-drawn `rounded-lg border` panels onto it changes their look, so that waits on a design call.
- **color-picker.** Feed `ColorPicker` a local lowercase `#rrggbb` value (`canonicalHex`): any other spelling never equals the plane's own hex, and the picker re-renders until React throws. Name `ColorPickerHue`'s range input with `aria-labelledby`, since its `aria-label` lands on the group.
- **file-upload** stays verbatim; `oxlint.config.ts` turns `react/set-state-in-effect` off for this one file.

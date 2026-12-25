import type { KeyboardEvent } from "react";

/**
 * Enter / Space activation for an element with `role="button"` and `tabIndex={0}`.
 *
 * Keys targeting a control inside the element are ignored here rather than
 * stopped in each child: stopping a React synthetic event also stops the native
 * one, which cuts off document-level listeners such as dnd-kit's keyboard drag.
 */
export function activateOnKey(event: KeyboardEvent, activate: () => void): void {
  if (event.target !== event.currentTarget) return;
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  activate();
}

/** Moves focus to `target` when the element that had it was removed or disabled. */
export function focusIfLost(
  target: () => HTMLElement | null | undefined,
  options?: FocusOptions,
): void {
  const active = document.activeElement;
  if (active === null || active === document.body) target()?.focus(options);
}

/** The kit `Button`'s focus ring, for a control that can't be one (a chip, a table cell, a grid row). */
export const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background";

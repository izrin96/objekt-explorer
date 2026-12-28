export type StackCopy = {
  objektId: string;
  collectionSlug: string;
  serial: number | null;
  serialEstimated: boolean;
  reprint?: true;
  transferable: boolean;
  onList: boolean;
};

export type CopyStack = { slug: string; copies: readonly StackCopy[] };

type Ticks = { has(id: string): boolean };

export type Block = "onList" | "untransferable";

const blockOf = (copy: StackCopy): Block | null =>
  copy.onList ? "onList" : copy.transferable ? null : "untransferable";

const addable = (copy: StackCopy) => blockOf(copy) === null;

const bySerial = (a: StackCopy, b: StackCopy) =>
  a.serial === b.serial ? 0 : a.serial === null ? 1 : b.serial === null ? -1 : a.serial - b.serial;

export function stacksOf(items: readonly StackCopy[]): CopyStack[] {
  const bySlug = new Map<string, StackCopy[]>();
  for (const item of items) {
    const copies = bySlug.get(item.collectionSlug);
    if (copies) copies.push(item);
    else bySlug.set(item.collectionSlug, [item]);
  }
  return [...bySlug].map(([slug, copies]) => ({
    slug,
    copies: copies.toSorted(bySerial),
  }));
}

export function pickedOf(stack: CopyStack, ticks: Ticks) {
  const copies = stack.copies.filter(addable);
  return {
    picked: copies.filter((copy) => ticks.has(copy.objektId)).length,
    count: copies.length,
  };
}

export type StackLine =
  | { kind: "choose"; count: number }
  | { kind: "picked"; picked: number; count: number }
  | { kind: "all"; count: number }
  | { kind: "onList"; count: number }
  | { kind: "untransferable"; count: number }
  | { kind: "block"; block: Block };

export type Tile =
  | { kind: "toggle"; copy: StackCopy; ticked: boolean; block: Block | null }
  | { kind: "dialog"; picked: number; lines: StackLine[] }
  | { kind: "blocked"; lines: StackLine[] };

export function tileOf(stack: CopyStack, ticked: Ticks): Tile {
  const [first, ...rest] = stack.copies;
  if (first && rest.length === 0) {
    return {
      kind: "toggle",
      copy: first,
      ticked: ticked.has(first.objektId),
      block: blockOf(first),
    };
  }

  const onList = stack.copies.filter((copy) => blockOf(copy) === "onList").length;
  const untransferable = stack.copies.filter((copy) => blockOf(copy) === "untransferable").length;
  const blockLines: StackLine[] = [];
  if (onList > 0) blockLines.push({ kind: "onList", count: onList });
  if (untransferable > 0) blockLines.push({ kind: "untransferable", count: untransferable });
  const { picked, count } = pickedOf(stack, ticked);

  if (count === 0) {
    const shared: Block | null =
      untransferable === 0 ? "onList" : onList === 0 ? "untransferable" : null;
    return { kind: "blocked", lines: shared ? [{ kind: "block", block: shared }] : blockLines };
  }
  const head: StackLine =
    picked === 0
      ? { kind: "choose", count }
      : picked === count
        ? { kind: "all", count }
        : { kind: "picked", picked, count };
  return { kind: "dialog", picked, lines: [head, ...blockLines] };
}

export function draftOf(stack: CopyStack, ticked: Ticks) {
  return new Set(
    stack.copies
      .filter((copy) => addable(copy) && ticked.has(copy.objektId))
      .map((copy) => copy.objektId),
  );
}

export type Row = { checked: boolean; block: Block | null };

export function rowOf(copy: StackCopy, draft: Ticks): Row {
  const block = blockOf(copy);
  return { checked: block === null && draft.has(copy.objektId), block };
}

export const selectAll = (stack: CopyStack) =>
  new Set(stack.copies.filter(addable).map((copy) => copy.objektId));

export const canSelectAll = (stack: CopyStack, draft: Ticks) =>
  stack.copies.some((copy) => addable(copy) && !draft.has(copy.objektId));

export type Confirm = { kind: "pick"; count: number } | { kind: "remove" } | { kind: "idle" };

export function confirmOf(stack: CopyStack, draft: Ticks, ticked: Ticks): Confirm {
  const { picked } = pickedOf(stack, draft);
  if (picked > 0) return { kind: "pick", count: picked };
  return pickedOf(stack, ticked).picked > 0 ? { kind: "remove" } : { kind: "idle" };
}

export function applyStack<V>(
  ticked: ReadonlyMap<string, V>,
  stack: CopyStack,
  draft: Ticks,
  valueOf: (copy: StackCopy) => V,
) {
  const ids = new Set(stack.copies.map((copy) => copy.objektId));
  const kept = draftOf(stack, draft);
  const next = new Map([...ticked].filter(([id]) => !ids.has(id) || kept.has(id)));
  for (const copy of stack.copies) {
    if (kept.has(copy.objektId) && !next.has(copy.objektId)) next.set(copy.objektId, valueOf(copy));
  }
  return next;
}

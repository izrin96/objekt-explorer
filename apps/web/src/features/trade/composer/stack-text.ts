import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { Block, StackCopy, StackLine } from "./copy-stacks";

export const blockText = (block: Block) =>
  block === "onList" ? m.trade_composer_add_on_list() : m.offer_flag_not_transferable();

export const serialText = ({ serial, serialEstimated }: StackCopy) =>
  serial === null
    ? m.offer_serial_unnumbered()
    : serialEstimated
      ? m.offer_picker_serial_estimated({ serial })
      : `#${serial}`;

export function lineText(line: StackLine) {
  const count = "count" in line ? formatCount(line.count) : "";
  switch (line.kind) {
    case "choose":
      return (line.count === 1 ? m.offer_picker_choose_one : m.offer_picker_choose)({ count });
    case "picked":
      return m.offer_picker_picked({ picked: formatCount(line.picked), count });
    case "all":
      return line.count === 1
        ? m.offer_picker_all_picked_one()
        : m.offer_picker_all_picked({ count });
    case "onList":
      return m.trade_composer_add_on_list_count({ count });
    case "untransferable":
      return m.trade_composer_add_untransferable_count({ count });
    case "block":
      return blockText(line.block);
  }
}

export const labelOf = (name: string, lines: readonly string[]) =>
  lines.reduce((label, line) => m.offer_picker_tile_name({ name: label, line }), name);

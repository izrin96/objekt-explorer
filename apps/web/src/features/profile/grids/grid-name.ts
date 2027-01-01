import { EDITION_LABEL } from "@/features/filters/labels";

import type { Grid } from "./shape-grids";

export function gridName({ member, season, edition }: Grid<unknown>) {
  const name = `${member} ${season}`;
  return edition === null ? name : `${name} · ${EDITION_LABEL[edition]}`;
}

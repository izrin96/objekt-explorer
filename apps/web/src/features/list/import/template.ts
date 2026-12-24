import type { ListType } from "@repo/api/schemas/list";

import { valueColumnsOf } from "./import-rows";

export function templateCsv(list: { listType: ListType; isProfileBind: boolean }) {
  return [
    "collection_id",
    ...(list.isProfileBind ? ["serial"] : []),
    ...valueColumnsOf(list.listType),
  ].join(",");
}

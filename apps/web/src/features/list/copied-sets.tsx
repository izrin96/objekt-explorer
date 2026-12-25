import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export function CopiedSets({ sets, loosened }: { sets?: number; loosened?: number }) {
  return (
    <>
      {sets ? <p>{m.list_set_copy_kept({ count: formatCount(sets) })}</p> : null}
      {loosened ? <p>{m.list_set_copy_loose({ count: formatCount(loosened) })}</p> : null}
    </>
  );
}

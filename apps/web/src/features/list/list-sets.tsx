import type { NearVerb } from "@repo/api/schemas/trade";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { memo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { selectIsSelecting, useSelection } from "@/stores/selection";

import type { SetGroup } from "./set-entries";
import type { SetListTerms } from "./set-label";
import { type SetActions, SetTile } from "./set-tile";
import { entrySetView } from "./set-tile-view";
import { SET_ITEM, SET_TOGGLES, SetToggle } from "./set-toggle";

const LIST_SETS_SHOWN = 8;

/** The heading of a list page's sets, or of its loose objekts. */
export function ListPartHeading({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="font-display flex items-baseline gap-2 text-lg font-semibold">
      {title}
      <span className="text-muted-foreground text-sm font-normal">{formatCount(count)}</span>
    </h2>
  );
}

function toggleSet(members: readonly ListObjekt[]) {
  const { ids, drop, selectAll } = useSelection.getState();
  const own = members.map((objekt) => objekt.id);
  if (own.every((id) => ids.has(id))) drop(own);
  else selectAll([...ids, ...own]);
}

type TileProps = {
  terms: SetListTerms;
  /** slugs that match, or are near with `near`: they come first and are ringed */
  matches?: ReadonlySet<string>;
  near?: NearVerb;
  onOpen: (objekt: ListObjekt) => void;
  actions?: SetActions;
};

// memo: a list can hold 500 sets, and each tick would draw every one again
const ListSet = memo(function ListSet({
  members,
  terms,
  matches,
  near,
  onOpen,
  actions,
  selecting,
  pressed,
}: TileProps & {
  members: readonly ListObjekt[];
  selecting: boolean;
  pressed: boolean;
}) {
  const item = useRef<HTMLLIElement>(null);
  const view = entrySetView(members, terms, { matches, near });
  return (
    <li ref={item} className={cn(SET_ITEM, "p-1")}>
      {selecting ? (
        <SetToggle
          name={view.name}
          label={view.label}
          objekts={view.objekts.flatMap(({ objekt }) => objekt ?? [])}
          pressed={pressed}
          onToggle={() => {
            flushSync(() => toggleSet(members));
            // with nothing ticked any more, the page may leave select mode and swap the tile
            if (document.activeElement === document.body) {
              item.current?.querySelector("button")?.focus();
            }
          }}
        />
      ) : (
        <SetTile
          set={view}
          onOpen={(opened) => {
            const objekt = members.find((member) => member.id === opened.id);
            if (objekt) onOpen(objekt);
          }}
          actions={actions}
        />
      )}
    </li>
  );
});

/** A list page's sets, whole; while objekts are being selected each is ticked whole. */
export function ListSets({ sets, ...tile }: TileProps & { sets: readonly SetGroup<ListObjekt>[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [all, setAll] = useState(false);
  const ids = useSelection((s) => s.ids);
  const selecting = useSelection(selectIsSelecting);
  const shown = all ? sets : sets.slice(0, LIST_SETS_SHOWN);

  const showAll = () => {
    flushSync(() => setAll(true));
    list.current?.children[LIST_SETS_SHOWN]?.querySelector("button")?.focus();
  };

  return (
    <div className="flex flex-col gap-2">
      <ul ref={list} className={cn(SET_TOGGLES, "-m-1 gap-0")}>
        {shown.map(({ id, members }) => (
          <ListSet
            key={id}
            {...tile}
            members={members}
            selecting={selecting}
            pressed={selecting && members.every((objekt) => ids.has(objekt.id))}
          />
        ))}
      </ul>
      {shown.length < sets.length ? (
        <Button variant="outline" size="sm" className="self-start" onClick={showAll}>
          {m.list_set_show_all({ count: formatCount(sets.length) })}
        </Button>
      ) : null}
    </div>
  );
}

import type { AddableObjekt, AddTarget } from "@/features/list/add-to-list-source";
import { addToListInput, toSource } from "@/features/list/add-to-list-source";
import { EMPTY_SIDE, startSideInput } from "@/features/trade/composer/side-draft";

export type DraftCalls = {
  startSide: (input: ReturnType<typeof startSideInput>) => Promise<{ slug: string }>;
  addToList: (input: ReturnType<typeof addToListInput>) => Promise<{ entries: readonly unknown[] }>;
  deletePost: (input: { slug: string }) => Promise<unknown>;
  /** the account's lists as the composer will know them: it drops a slug that isn't there */
  readLists: () => Promise<readonly { slug: string }[]>;
};

export type DraftInput = {
  address: string;
  listName: string;
  tokenIds: string[];
  wants: AddableObjekt[];
  wantOnly: NonNullable<AddTarget["wantOnly"]>;
};

export class NoSparesLeftError extends Error {
  constructor(readonly leftOut: number) {
    super("no spares left");
  }
}

const SWAP = { kind: "swap", alsoPay: false, alsoSwap: false } as const;
const WANT_LIST = { listType: "want", isProfileBind: false, profileAddress: null } as const;

export async function makeDraft(
  calls: DraftCalls,
  { address, listName, tokenIds, wants, wantOnly }: DraftInput,
) {
  const side = { ...EMPTY_SIDE, profileAddress: address };
  const add = (slug: string, from: Parameters<typeof addToListInput>[0]["from"], topUp = false) =>
    calls.addToList(
      addToListInput({
        slug,
        skipDups: true,
        topUp,
        from,
        isSale: false,
        isQyop: false,
        price: null,
        note: "",
      }),
    );

  const { slug: have } = await calls.startSide(
    startSideInput("have", side, [], SWAP, listName, undefined),
  );
  try {
    const { entries } = await add(have, { type: "objekts", tokenIds });
    const leftOut = tokenIds.length - entries.length;
    if (entries.length === 0) throw new NoSparesLeftError(leftOut);

    const { slug: want } = await calls.startSide(
      startSideInput("want", side, [], SWAP, listName, have),
    );
    const { from } = toSource(
      WANT_LIST,
      { objekts: wants, wantOnly },
      { version: wantOnly.version },
    )!;
    await add(want, from, true);
    const lists = await calls.readLists();
    if (![have, want].every((slug) => lists.some((list) => list.slug === slug))) {
      throw new Error("the new lists were not read");
    }
    return { have, want, leftOut };
  } catch (error) {
    // if this fails too, Your posts lists the draft
    await calls.deletePost({ slug: have }).catch(() => {});
    throw error;
  }
}

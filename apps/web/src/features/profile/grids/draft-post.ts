import type { AddableObjekt, AddTarget } from "@/features/list/add-to-list-source";
import { addToListInput, toSource } from "@/features/list/add-to-list-source";
import { EMPTY_SIDE, startSideInput } from "@/features/trade/composer/side-draft";

export type DraftCalls = {
  startSide: (input: ReturnType<typeof startSideInput>) => Promise<{ slug: string }>;
  addToList: (input: ReturnType<typeof addToListInput>) => Promise<{ entries: readonly unknown[] }>;
  deletePost: (input: { slug: string }) => Promise<unknown>;
  /** must reject when the lists can't be read: the composer drops a slug it doesn't know */
  readLists: () => Promise<unknown>;
};

export type DraftInput = {
  address: string;
  /** the name of both lists behind the sides */
  name: string;
  tokenIds: string[];
  wants: AddableObjekt[];
  wantOnly: NonNullable<AddTarget["wantOnly"]>;
};

/** None of the spares could be added: the profile no longer holds them or can't send them. */
export class NoSparesLeftError extends Error {
  constructor(readonly leftOut: number) {
    super("no spares left");
  }
}

const SWAP = { kind: "swap", alsoPay: false, alsoSwap: false } as const;
const WANT_LIST = { listType: "want", isProfileBind: false, profileAddress: null } as const;

/** Makes both sides of a Swap post not yet posted, or nothing. */
export async function makeDraft(
  calls: DraftCalls,
  { address, name, tokenIds, wants, wantOnly }: DraftInput,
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
    startSideInput("have", side, [], SWAP, name, undefined),
  );
  try {
    const { entries } = await add(have, { type: "objekts", tokenIds });
    const leftOut = tokenIds.length - entries.length;
    if (entries.length === 0) throw new NoSparesLeftError(leftOut);

    const { slug: want } = await calls.startSide(
      startSideInput("want", side, [], SWAP, name, have),
    );
    const { from } = toSource(
      WANT_LIST,
      { objekts: wants, wantOnly },
      { version: wantOnly.version },
    )!;
    await add(want, from, true);
    await calls.readLists();
    return { have, want, leftOut };
  } catch (error) {
    // the draft holds only what this call put there; if this fails too, Your posts lists it
    await calls.deletePost({ slug: have }).catch(() => {});
    throw error;
  }
}

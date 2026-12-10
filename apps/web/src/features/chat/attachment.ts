import type { ObjektCardInput, PostCardInput, PostCardView } from "@repo/api/schemas/chat";
import type { ListType } from "@repo/api/schemas/list";
import type { ValidObjekt } from "@repo/lib/types/objekt";

type ObjektAttachment = {
  kind: "objekt";
  input: ObjektCardInput;
  objekt: ValidObjekt;
  listName: string | null;
  listType?: ListType;
};

export type PostAttachment = {
  kind: "post";
  input: PostCardInput;
  view: PostCardView;
  collections: Readonly<Record<string, ValidObjekt>>;
};

export type Attachment = ObjektAttachment | PostAttachment;

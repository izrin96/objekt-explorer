import type { OpenSideObjekt } from "./near";
import type { PostSideData } from "./post-types";

export type SideProps = {
  side: PostSideData;
  narrowed: boolean;
  onOpen: OpenSideObjekt;
  owner?: boolean;
  label?: string;
};

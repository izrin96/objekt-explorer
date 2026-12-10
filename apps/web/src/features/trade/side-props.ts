import type { OpenObjekt } from "./near";
import type { PostSideData } from "./post-types";

export type SideProps = {
  side: PostSideData;
  narrowed: boolean;
  onOpen: OpenObjekt;
  owner?: boolean;
  label?: string;
};

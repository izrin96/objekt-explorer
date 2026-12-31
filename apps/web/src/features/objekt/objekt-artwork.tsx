import type { ValidObjekt } from "@repo/lib/types/objekt";

import { ObjektSidebar } from "./objekt-sidebar";
import { getCollectionShortNo } from "./objekt-utils";
import { thumbnailProps } from "./thumbnail-props";

type ObjektArtworkProps = {
  objekt: ValidObjekt;
  image?: "thumbnail" | "front";
  hideSerial?: boolean;
  priority?: boolean;
  fetchPriority?: "high";
  alt?: string;
};

export function ObjektArtwork({
  objekt,
  image = "thumbnail",
  hideSerial = false,
  priority = false,
  fetchPriority,
  alt = `${objekt.member} ${getCollectionShortNo(objekt)}`,
}: ObjektArtworkProps) {
  return (
    <>
      <img
        {...(image === "front"
          ? { loading: "eager", src: objekt.frontImage }
          : thumbnailProps(objekt.thumbnailImage, priority))}
        alt={alt}
        fetchPriority={fetchPriority}
        decoding="async"
        draggable={false}
        className="absolute inset-0 size-full object-cover"
      />
      <ObjektSidebar objekt={objekt} hideSerial={hideSerial} />
    </>
  );
}

import { BANNER_ASPECT_RATIO } from "@repo/lib/banner";
import type { RefObject } from "react";

import "react-advanced-cropper/dist/style.css";

import { Cropper, type CropperRef } from "react-advanced-cropper";

export function BannerCropper({
  url,
  cropperRef,
  onReady,
  onError,
}: {
  url: string;
  cropperRef: RefObject<CropperRef | null>;
  onReady: () => void;
  onError: () => void;
}) {
  return (
    <div className="h-52 w-full">
      <Cropper
        ref={cropperRef}
        src={url}
        aspectRatio={() => BANNER_ASPECT_RATIO}
        onReady={onReady}
        onError={onError}
      />
    </div>
  );
}

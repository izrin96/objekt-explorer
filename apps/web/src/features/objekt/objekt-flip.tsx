import { ImageBrokenIcon, SpeakerHighIcon, SpeakerSlashIcon } from "@phosphor-icons/react";
import { mediaKind } from "@repo/lib/collection-media";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Fragment, type ReactNode, type RefObject, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { ObjektArtwork } from "./objekt-artwork";
import { ObjektSidebar } from "./objekt-sidebar";
import { isReprint } from "./reprint";
import { ReprintChip } from "./reprint-chip";
import { ReprintFrame, ReprintSheen } from "./reprint-glow";

function MotionFront({
  objekt,
  src,
  videoRef,
}: {
  objekt: ValidObjekt;
  src: string;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  return (
    <>
      <video
        ref={videoRef}
        src={src}
        poster={objekt.frontImage}
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
        disablePictureInPicture
        className="absolute inset-0 size-full object-cover"
      />
      <ObjektSidebar objekt={objekt} />
    </>
  );
}

function Side({
  back = false,
  reprint,
  children,
}: {
  back?: boolean;
  reprint: boolean;
  children: ReactNode;
}) {
  const Frame = reprint ? ReprintFrame : Fragment;
  return (
    <div className={cn("absolute inset-0 isolate backface-hidden", back && "rotate-y-180")}>
      <Frame>
        <div
          className={cn(
            "rounded-photocard absolute inset-0 overflow-hidden",
            !back && "bg-secondary",
          )}
        >
          {children}
        </div>
      </Frame>
    </div>
  );
}

export function ObjektFlip({ objekt }: { objekt: ValidObjekt }) {
  const [flipped, setFlipped] = useState(false);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const videoRef = useRef<HTMLVideoElement>(null);
  const [soundOn, setSoundOn] = useState(false);
  const reprint = isReprint(objekt);
  const motion = !!objekt.frontMedia && mediaKind(objekt.frontMedia) === "video" && !reduceMotion;

  // React sets `muted` only on mount, so sound is toggled on the element itself
  function setSound(on: boolean) {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !on;
    setSoundOn(on);
    if (!on) return;
    // a browser that refuses sound pauses the video, so fall back to the muted loop
    video.play().catch(() => {
      video.muted = true;
      void video.play().catch(() => {});
      setSoundOn(false);
    });
  }

  return (
    <div className="@container relative">
      <button
        type="button"
        aria-pressed={flipped}
        aria-label={m.objekt_flip_card_aria()}
        onClick={() => {
          if (!flipped && soundOn) setSound(false);
          setFlipped(!flipped);
        }}
        className="focus-visible:ring-ring rounded-photocard block w-full cursor-pointer outline-none perspective-distant focus-visible:ring-2"
      >
        <div
          className={cn(
            "aspect-photocard relative w-full transition-transform duration-350 ease-out transform-3d motion-reduce:transition-none",
            flipped && "rotate-y-180",
          )}
        >
          <Side reprint={reprint}>
            {motion && objekt.frontMedia ? (
              <MotionFront objekt={objekt} src={objekt.frontMedia} videoRef={videoRef} />
            ) : (
              <ObjektArtwork objekt={objekt} image="front" />
            )}
            {reprint ? (
              <>
                <ReprintSheen />
                <ReprintChip
                  decorative
                  className={cn(
                    "absolute start-2 h-5 px-1 text-xs shadow-xs",
                    motion && objekt.hasAudio ? "top-11" : "top-2",
                  )}
                />
              </>
            ) : null}
          </Side>
          <Side back reprint={reprint}>
            {objekt.backImage ? (
              <img
                src={objekt.backImage}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full object-cover"
              />
            ) : (
              <div
                className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center"
                style={{ background: objekt.backgroundColor, color: objekt.textColor }}
              >
                <ImageBrokenIcon size={32} weight="light" />
                <span className="text-xs font-medium">{m.objekt_no_back_image()}</span>
              </div>
            )}
          </Side>
        </div>
      </button>
      {motion && objekt.hasAudio && !flipped ? (
        <Button
          size="icon-sm"
          variant="secondary"
          aria-pressed={soundOn}
          aria-label={m.objekt_sound_aria()}
          onClick={() => setSound(!soundOn)}
          className="absolute top-2 left-2 rounded-full"
        >
          {soundOn ? <SpeakerHighIcon weight="fill" /> : <SpeakerSlashIcon weight="fill" />}
        </Button>
      ) : null}
    </div>
  );
}

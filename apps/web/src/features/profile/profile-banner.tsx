import type { PublicProfile } from "@repo/api/schemas/profile";
import { useEffect, useRef, useState, type Ref } from "react";

import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

function BannerMedia({
  url,
  type,
  decorative,
  videoRef,
}: {
  url: string;
  type: string;
  decorative?: boolean;
  videoRef?: Ref<HTMLVideoElement>;
}) {
  if (type.startsWith("video")) {
    return (
      <video
        ref={videoRef}
        className="absolute size-full object-cover object-center"
        src={url}
        autoPlay
        loop
        muted
        playsInline
      />
    );
  }
  return (
    <img
      src={url}
      className="absolute size-full object-cover object-center"
      alt={decorative ? "" : m.profile_banner_alt()}
    />
  );
}

const ECHO_WIDTH = 64;

function VideoEcho({ video }: { video: HTMLVideoElement | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!video || !canvas || !context || !("requestVideoFrameCallback" in video)) return;

    // Safari before 17.4 has no checkVisibility; draw every frame there
    const canCheck = "checkVisibility" in canvas;
    let handle = 0;
    const draw = () => {
      if (video.videoWidth && (!canCheck || canvas.checkVisibility())) {
        // setting the height clears the canvas even when it is unchanged
        const height = Math.round((ECHO_WIDTH * video.videoHeight) / video.videoWidth);
        if (canvas.height !== height) canvas.height = height;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      handle = video.requestVideoFrameCallback(draw);
    };
    handle = video.requestVideoFrameCallback(draw);
    return () => video.cancelVideoFrameCallback(handle);
  }, [video]);

  return (
    <canvas
      ref={canvasRef}
      width={ECHO_WIDTH}
      className="absolute size-full object-cover object-center"
    />
  );
}

function GradientBanner({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "to-background absolute inset-0 bg-linear-to-b from-transparent from-70% to-100%",
        className,
      )}
    />
  );
}

const HINT_HEIGHT = 136;

const BANNER_HEIGHT =
  "h-[calc(min(100vw,var(--breakpoint-2xl))/var(--aspect-banner))] [[data-wide]_&]:h-[calc(100vw/var(--aspect-banner))]";

export function ProfileBanner({ profile }: { profile: PublicProfile }) {
  const hidden = useSettings((s) => s.hideBanner);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);

  const url = profile.bannerImgUrl;
  const type = profile.bannerImgType;
  if (!url || !type) return null;

  return (
    <>
      {!hidden && (
        <div className="absolute -top-5 left-1/2 -z-5 w-screen -translate-x-1/2 overflow-hidden">
          <div
            className={cn(
              "mx-auto w-full max-w-[calc(var(--breakpoint-2xl)+120px)] [[data-wide]_&]:max-w-none",
              BANNER_HEIGHT,
            )}
          >
            <div className="relative h-full 2xl:mask-x-from-[calc(100%-96px)]">
              <BannerMedia url={url} type={type} videoRef={setVideo} />
              <GradientBanner />
            </div>
          </div>
        </div>
      )}

      <div
        aria-hidden
        className={cn(
          "absolute -top-5 left-1/2 -z-10 w-screen -translate-x-1/2 overflow-hidden",
          !hidden && [BANNER_HEIGHT, "max-2xl:hidden"],
        )}
        style={hidden ? { height: `${HINT_HEIGHT}px` } : undefined}
      >
        {!hidden && type.startsWith("video") ? (
          <VideoEcho video={video} />
        ) : (
          <BannerMedia url={url} type={type} decorative />
        )}
        {hidden && <div className="bg-background/85 absolute inset-0 dark:bg-black/35" />}
        <GradientBanner className={hidden ? "from-0% backdrop-blur-2xl" : "backdrop-blur-xl"} />
      </div>

      {!hidden && (
        <div className="aspect-banner pointer-events-none -mt-5 -mb-4 md:-mb-8 lg:-mb-10 xl:-mb-14" />
      )}
    </>
  );
}

import { type ReactNode, type Ref, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const COLOURS = ["#ff7ac0", "#7fd0ff", "#8dffb8", "#c9a2ff", "#ffffff", "#ffe48a", "#8fa2ff"];

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

const random = seededRandom(20_261_227);
const between = (min: number, max: number) => Math.round((min + random() * (max - min)) * 10) / 10;
const colour = () => COLOURS[Math.floor(random() * COLOURS.length)];

function insideCard() {
  for (;;) {
    const x = between(2, 98);
    const y = between(2, 98);
    const onTag = x < 24 && y < 13;
    const onBand = x > 86 && y > 5 && y < 95;
    if (!onTag && !onBand) return { x, y };
  }
}

function aroundCard(side: number) {
  const along = between(4, 96);
  if (side === 0) return { x: between(-6, -3), y: along };
  if (side === 1) return { x: between(103, 106), y: along };
  if (side === 2) return { x: along, y: between(-3.5, -2) };
  return { x: along, y: between(102, 104) };
}

const STARS = Array.from({ length: 38 }, (_, i) => ({
  ...(i < 30 ? insideCard() : aroundCard(i % 4)),
  size: random() < 0.7 ? between(4.5, 8) : between(8, 12.5),
  colour: colour(),
  duration: between(1.6, 3.8),
  delay: between(-4, 0),
}));

type Star = (typeof STARS)[number];

const CARD_STARS_FROM_PX = 100;
const FADE_MS = 200;

// the marks take their largest share of the card at CARD_STARS_FROM_PX
function clearOfMarks({ x, y }: Star) {
  if (x < 5 || x > 84 || y < 4 || y > 96) return false;
  const onChip = x < 32 && y < 27;
  const onControls = x > 46 && y < 20;
  const onCount = x < 28 && y > 86;
  const onRatio = x > 58 && y > 86;
  return !onChip && !onControls && !onCount && !onRatio;
}

const CARD_STARS = STARS.filter(clearOfMarks).slice(0, 16);

const DUST = Array.from({ length: 70 }, () => ({
  ...insideCard(),
  radius: between(0.4, 1),
  colour: colour(),
  opacity: between(0.4, 0.8),
}));

export function ReprintFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <span
        aria-hidden
        className="reprint-halo reprint-turning pointer-events-none absolute -inset-0.75 -z-1 rounded-[calc(var(--radius-photocard)+--spacing(0.75))]"
      />
      {children}
      <ReprintOverlay />
    </>
  );
}

function ReprintOverlay() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="reprint-rim reprint-turning rounded-photocard absolute inset-0" />
      {STARS.map((star) => (
        <StarMark
          key={`${star.x},${star.y}`}
          star={star}
          width={`${star.size}px`}
          glow={[star.size * 0.25, star.size * 0.6]}
        />
      ))}
    </span>
  );
}

function StarMark({ star, width, glow }: { star: Star; width: string; glow: [number, number] }) {
  const { x, y, colour: fill, duration, delay } = star;
  return (
    <svg
      viewBox="-10 -10 20 20"
      className="reprint-star absolute -translate-1/2 overflow-visible"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width,
        filter: `drop-shadow(0 0 ${glow[0]}px ${fill}) drop-shadow(0 0 ${glow[1]}px ${fill})`,
        animationDuration: `${duration}s`,
        animationDelay: `${delay}s`,
      }}
    >
      <path d="M0-10Q1.2-1.2 10 0Q1.2 1.2 0 10Q-1.2 1.2-10 0Q-1.2-1.2 0-10Z" fill={fill} />
      <circle r="2.2" fill="#fff" />
    </svg>
  );
}

/** The drawer's rim standing still, for a picture that shows the RS chip. */
export function ReprintRim({ ref }: { ref?: Ref<HTMLSpanElement> }) {
  return (
    <span
      ref={ref}
      aria-hidden
      className="reprint-rim rounded-photocard pointer-events-none absolute inset-0 [--reprint-turn:-60deg]"
    />
  );
}

/** The rim of an `ObjektCard`, with stars under a mouse or keyboard focus. */
export function ReprintEdge() {
  const ref = useRef<HTMLSpanElement>(null);
  const [stars, setStars] = useState<"off" | "on" | "leaving">("off");

  useEffect(() => {
    const picture = ref.current?.parentElement;
    const withControls = picture?.parentElement;
    if (!picture || !withControls) return;
    // in a picker the tile around the card takes the focus
    const focusable = picture.closest('[tabindex="0"], button, a[href]');

    let hovered = false;
    let focused = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      clearTimeout(timer);
      if ((hovered || focused) && picture.offsetWidth >= CARD_STARS_FROM_PX) {
        setStars("on");
        return;
      }
      setStars((now) => (now === "on" ? "leaving" : now));
      timer = setTimeout(() => setStars("off"), FADE_MS);
    };

    const listening = new AbortController();
    const { signal } = listening;
    const hover = (on: boolean) => (event: PointerEvent) => {
      hovered = on && event.pointerType === "mouse";
      update();
    };
    withControls.addEventListener("pointerenter", hover(true), { signal });
    withControls.addEventListener("pointerleave", hover(false), { signal });
    const focus = () => {
      focused = focusable?.matches(":focus-visible") ?? false;
      update();
    };
    focusable?.addEventListener("focus", focus, { signal });
    focusable?.addEventListener("blur", focus, { signal });
    return () => {
      listening.abort();
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <ReprintRim ref={ref} />
      {stars === "off" ? null : (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-200 ease-out starting:opacity-0",
            stars === "leaving" && "opacity-0",
          )}
        >
          {CARD_STARS.map((star) => (
            <StarMark
              key={`${star.x},${star.y}`}
              star={star}
              width={`${Math.max(3.4, star.size / 2)}cqi`}
              glow={[1.5, 4]}
            />
          ))}
        </span>
      )}
    </>
  );
}

export function ReprintSheen() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="reprint-pastel absolute inset-0" />
      <span className="reprint-sheen absolute inset-0" />
      <svg className="absolute inset-0 size-full">
        {DUST.map(({ x, y, radius, colour: fill, opacity }) => (
          <circle
            key={`${x},${y}`}
            cx={`${x}%`}
            cy={`${y}%`}
            r={radius}
            fill={fill}
            opacity={opacity}
          />
        ))}
      </svg>
    </span>
  );
}

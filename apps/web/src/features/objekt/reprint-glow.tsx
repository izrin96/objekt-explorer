import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const COLOURS = ["#ff7ac0", "#7fd0ff", "#8dffb8", "#c9a2ff", "#ffffff", "#ffe48a", "#8fa2ff"];

/** Seeded, so the server and the browser draw the same markup. */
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

/** In percent of the card: clear of the RS tag, and of the band at the end that holds the serial. */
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

const DUST = Array.from({ length: 70 }, () => ({
  ...insideCard(),
  radius: between(0.4, 1),
  colour: colour(),
  opacity: between(0.4, 0.8),
}));

/** The rim, its glow and the stars around a reprint's card; the card stays free to flip inside. */
export function ReprintFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate">
      <span
        aria-hidden
        className="reprint-halo pointer-events-none absolute -inset-0.75 -z-1 rounded-[calc(var(--radius-photocard)+--spacing(0.75))]"
      />
      {children}
      <ReprintRim />
    </div>
  );
}

function ReprintRim() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="reprint-rim rounded-photocard absolute inset-0" />
      {STARS.map(({ x, y, size, colour: glow, duration, delay }) => (
        <svg
          key={`${x},${y}`}
          viewBox="-10 -10 20 20"
          className="reprint-star absolute -translate-1/2 overflow-visible"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            width: size,
            filter: `drop-shadow(0 0 ${size * 0.25}px ${glow}) drop-shadow(0 0 ${size * 0.6}px ${glow})`,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
          }}
        >
          <path d="M0-10Q1.2-1.2 10 0Q1.2 1.2 0 10Q-1.2 1.2-10 0Q-1.2-1.2 0-10Z" fill={glow} />
          <circle r="2.2" fill="#fff" />
        </svg>
      ))}
    </span>
  );
}

/** The pastel sheen and the dust on a reprint's photo; goes inside the face it covers. */
export function ReprintSheen({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("pointer-events-none absolute inset-0", className)}>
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

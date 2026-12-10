function parseHex(color: string): [number, number, number] | null {
  const hex = color.trim();
  if (!hex.startsWith("#")) return null;
  const body = hex.slice(1);
  const full =
    body.length === 3
      ? body
          .split("")
          .map((c) => c + c)
          .join("")
      : body;
  if (full.length !== 6 || !/^[0-9a-f]{6}$/i.test(full)) return null;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

function luminance(color: string): number | null {
  const rgb = parseHex(color);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const INK_DARK = "#111111";
const INK_LIGHT = "#ffffff";

const CROSSOVER = Math.sqrt(1.05 * ((luminance(INK_DARK) ?? 0) + 0.05)) - 0.05;

/** Ink for text on a solid `color`. */
export function inkOn(color: string, threshold = CROSSOVER): string {
  const l = luminance(color);
  if (l === null) return "var(--foreground)";
  return l > threshold ? INK_DARK : INK_LIGHT;
}

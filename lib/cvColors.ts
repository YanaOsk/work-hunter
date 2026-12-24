// Colour helpers for CV templates. Every accent in CV_ACCENT_COLORS (including
// white and pale pastels) must stay readable, so templates derive the shades
// they need from the accent instead of using it raw.

function parse(hex: string): [number, number, number] {
  let h = (hex || "").trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return [124, 58, 237];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex([r, g, b]: [number, number, number]): string {
  return "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mix `hex` toward `target` by `amount` (0..1). */
export function mix(hex: string, target: string, amount: number): string {
  const a = parse(hex);
  const b = parse(target);
  return toHex([a[0] + (b[0] - a[0]) * amount, a[1] + (b[1] - a[1]) * amount, a[2] + (b[2] - a[2]) * amount]);
}

export function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Darken until the colour reaches `min` contrast against `bg`. */
function darkenTo(hex: string, bg: string, min: number): string {
  if (contrast(hex, bg) >= min) return hex.toLowerCase();
  // Near-white accents carry no hue worth keeping — use a neutral ink.
  if (luminance(hex) > 0.85) return "#1f2937";
  for (let i = 1; i <= 20; i++) {
    const c = mix(hex, "#000000", i * 0.05);
    if (contrast(c, bg) >= min) return c;
  }
  return "#111827";
}

/** Accent safe for text / thin lines on white paper (≥ 3:1). */
export function inkOn(hex: string, bg = "#ffffff"): string {
  return darkenTo(hex, bg, 3);
}

/** Accent safe as a solid fill under white text (≥ 3.6:1 vs white). */
export function fillFor(hex: string): string {
  return darkenTo(hex, "#ffffff", 3.6);
}

/** A deep, dark version of the accent for large dark panels. */
export function deep(hex: string): string {
  if (luminance(hex) > 0.85) return "#1f2937";
  return mix(fillFor(hex), "#0b0f17", 0.45);
}

/** Very light tint of the accent for backgrounds. */
export function tint(hex: string, amount = 0.92): string {
  if (luminance(hex) > 0.85) return "#f3f4f6";
  return mix(hex, "#ffffff", amount);
}

/** Text colour (white or near-black) readable on `bg`. */
export function textOn(bg: string): string {
  return contrast(bg, "#ffffff") >= 3 ? "#ffffff" : "#111827";
}

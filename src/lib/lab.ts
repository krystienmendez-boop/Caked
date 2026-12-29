// Inspiration Lab rules and browser-side photo handling. Nothing here uses AI.
import { ROMAN, withTiers, type CakeDesign } from "./cake";

export const MAX_PHOTOS = 5;
export const MAX_ELEMENTS = 24;
export const MAX_PICKS = 5;

/** How the Element Library is organised. Colours are kept separately, as swatches. */
export const ELEMENT_CATEGORIES = [
  { id: "piping", label: "Piping & borders" },
  { id: "flowers", label: "Flowers" },
  { id: "ribbons", label: "Ribbons & bows" },
  { id: "textures", label: "Frosting textures" },
  { id: "pearls", label: "Pearls & embellishments" },
  { id: "shapes", label: "Shapes" },
  { id: "toppers", label: "Toppers" },
  { id: "finishes", label: "Decorative finishes" },
] as const;

export type ElementCategoryId = (typeof ELEMENT_CATEGORIES)[number]["id"];

/** A detail the visitor cut out of one of their own photographs. */
export interface LabElement {
  id: string;
  photoId: string;
  category: ElementCategoryId;
  /** The isolated cut-out, as a small image. */
  src: string;
  /** The visitor's own words about it. */
  note: string;
}

export const isElementCategory = (v: unknown): v is ElementCategoryId =>
  ELEMENT_CATEGORIES.some((c) => c.id === v);

/** Moves an element one place earlier (-1) or later (1) among the elements of its own category. */
export function moveElement(list: LabElement[], id: string, direction: -1 | 1): LabElement[] {
  const from = list.findIndex((e) => e.id === id);
  const el = list[from];
  if (!el) return list;
  let to = from + direction;
  while (list[to] && list[to]?.category !== el.category) to += direction;
  const other = list[to];
  if (!other) return list;
  const next = [...list];
  next[from] = other;
  next[to] = el;
  return next;
}

/** The parts of a brief that set Studio options directly: the kept colours and the tier count. */
export interface BriefSent {
  picks: string[];
  tiers: number;
}

/**
 * Carries a brief into a Studio design: the first three kept colours become frosting, piping & ribbon,
 * and flowers. Only what changed in the Lab since `last` is applied, so Studio edits are kept.
 */
export function applyBrief(
  design: CakeDesign,
  brief: BriefSent,
  last?: BriefSent | null,
): CakeDesign {
  let next = design;
  if (!last || last.tiers !== brief.tiers) next = withTiers(next, brief.tiers);
  if (!last || last.picks.join() !== brief.picks.join()) {
    const [color, accent, bloom] = brief.picks;
    next = {
      ...next,
      ...(color ? { color } : {}),
      ...(accent ? { accent } : {}),
      ...(bloom ? { bloom } : {}),
    };
  }
  return next;
}

/** Which saved details to show beside each Design Studio step. */
export const STEP_ELEMENTS: Record<string, ElementCategoryId[]> = {
  shape: ["shapes"],
  tiers: ["shapes"],
  frosting: ["textures"],
  piping: ["piping"],
  flowers: ["flowers"],
  ribbon: ["ribbons"],
  texture: ["textures"],
  details: ["pearls", "toppers", "finishes"],
};

/** A plain-English word for a colour, so a summary reads naturally. */
export function colourWord(hex: string): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const c = max - min;
  if (c < 0.07)
    return l > 0.92
      ? "white"
      : l > 0.7
        ? "pale grey"
        : l > 0.3
          ? "grey"
          : l > 0.12
            ? "charcoal"
            : "black";
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h = (h * 60 + 360) % 360;
  if (l > 0.82 && h >= 20 && h < 75) return c < 0.2 ? "ivory" : "pale yellow";
  const tone = l > 0.8 ? "pale " : l > 0.62 ? "soft " : l < 0.36 ? "deep " : "";
  if (h < 15 || h >= 335) return l > 0.62 ? `${tone}pink` : l < 0.36 ? "burgundy" : "red";
  if (h < 45)
    return l < 0.45 ? `${l < 0.25 ? "dark " : ""}brown` : l > 0.7 ? `${tone}peach` : "terracotta";
  if (h < 70) return l < 0.45 ? "bronze" : l > 0.7 ? `${tone}yellow` : "gold";
  if (h < 165) return `${tone}green`;
  if (h < 200) return `${tone}teal`;
  if (h < 255) return `${tone}blue`;
  if (h < 295) return `${tone}violet`;
  return l > 0.62 ? `${tone}pink` : `${tone}plum`;
}

const TIER_WORDS = ["single", "two", "three", "four", "five"] as const;

/** Writes the design summary from the saved elements and colours. The visitor can then edit it. */
export function writeSummary(input: {
  elements: LabElement[];
  picks: string[];
  tiers: number;
  /** Photo ids in the order the photographs are shown. */
  photoIds: string[];
}): string {
  const ref = (id: string) => `Reference ${ROMAN[input.photoIds.indexOf(id)] ?? "?"}`;
  const sources = new Set(input.elements.map((e) => e.photoId)).size;
  const lines = [
    `An original ${TIER_WORDS[input.tiers - 1] ?? "two"}-tier cake${
      sources
        ? `, combining details from ${sources} reference ${sources === 1 ? "photograph" : "photographs"}`
        : ""
    }.`,
  ];
  for (const cat of ELEMENT_CATEGORIES) {
    const els = input.elements.filter((e) => e.category === cat.id);
    if (!els.length) continue;
    const parts = els.map(
      (e) => `as in ${ref(e.photoId)}${e.note.trim() ? ` (${e.note.trim()})` : ""}`,
    );
    lines.push(`${cat.label}: ${parts.join("; ")}.`);
  }
  if (input.picks.length)
    lines.push(`Colours: ${input.picks.map((hex) => `${colourWord(hex)} ${hex}`).join(", ")}.`);
  return lines.join("\n");
}

/**
 * Tap selection: starting from one pixel, spreads to every connected pixel whose colour is close to it.
 * Marks the result in `mask` (1 = selected), adding to whatever is already there.
 */
export function growRegion(
  data: ArrayLike<number>,
  width: number,
  height: number,
  x: number,
  y: number,
  tolerance: number,
  mask: Uint8Array = new Uint8Array(width * height),
): Uint8Array {
  const sx = Math.min(width - 1, Math.max(0, Math.round(x)));
  const sy = Math.min(height - 1, Math.max(0, Math.round(y)));
  const seed = (sy * width + sx) * 4;
  const r0 = data[seed] ?? 0;
  const g0 = data[seed + 1] ?? 0;
  const b0 = data[seed + 2] ?? 0;
  const limit = tolerance * tolerance;
  const seen = new Uint8Array(width * height);
  const stack = [sy * width + sx];
  seen[sy * width + sx] = 1;
  while (stack.length) {
    const p = stack.pop() as number;
    const i = p * 4;
    const dr = (data[i] ?? 0) - r0;
    const dg = (data[i + 1] ?? 0) - g0;
    const db = (data[i + 2] ?? 0) - b0;
    if (dr * dr + dg * dg + db * db > limit) continue;
    mask[p] = 1;
    const px = p % width;
    const near = [px > 0 ? p - 1 : -1, px < width - 1 ? p + 1 : -1, p - width, p + width];
    for (const q of near) {
      if (q < 0 || q >= seen.length || seen[q]) continue;
      seen[q] = 1;
      stack.push(q);
    }
  }
  return mask;
}

/** The smallest rectangle holding every selected pixel, or null when nothing is selected. */
export function maskBounds(mask: Uint8Array, width: number, height: number) {
  let x0 = width;
  let y0 = height;
  let x1 = -1;
  let y1 = -1;
  for (let p = 0; p < mask.length; p += 1) {
    if (!mask[p]) continue;
    const x = p % width;
    const y = (p - x) / width;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Cuts the selected area out of the photograph, with everything else transparent. Browser only. */
export function cutOut(
  img: HTMLImageElement,
  mask: Uint8Array,
  width: number,
  height: number,
): string | null {
  const box = maskBounds(mask, width, height);
  if (!box) return null;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mctx = maskCanvas.getContext("2d");
  if (!mctx) return null;
  const pixels = mctx.createImageData(width, height);
  for (let p = 0; p < mask.length; p += 1) pixels.data[p * 4 + 3] = mask[p] ? 255 : 0;
  mctx.putImageData(pixels, 0, 0);

  const toPhoto = img.naturalWidth / width;
  const scale = Math.min(1, 300 / (Math.max(box.w, box.h) * toPhoto));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(box.w * toPhoto * scale));
  out.height = Math.max(1, Math.round(box.h * toPhoto * scale));
  const ctx = out.getContext("2d");
  if (!ctx) return null;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(maskCanvas, box.x, box.y, box.w, box.h, 0, 0, out.width, out.height);
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(
    img,
    box.x * toPhoto,
    box.y * toPhoto,
    box.w * toPhoto,
    box.h * toPhoto,
    0,
    0,
    out.width,
    out.height,
  );
  // Browsers that cannot write WebP fall back to PNG by themselves.
  return out.toDataURL("image/webp", 0.86);
}

/** How many of the incoming photos fit under the five-photo limit. */
export function acceptPhotos(
  currentCount: number,
  incomingCount: number,
): { accepted: number; rejected: number } {
  const room = Math.max(0, MAX_PHOTOS - currentCount);
  const accepted = Math.min(room, Math.max(0, incomingCount));
  return { accepted, rejected: Math.max(0, incomingCount) - accepted };
}

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

/** Picks the dominant, visually distinct colours from RGBA pixel data. */
export function extractPalette(data: ArrayLike<number>, count = 5): string[] {
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    if ((data[i + 3] ?? 255) < 128) continue;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.r += r;
      bucket.g += g;
      bucket.b += b;
      bucket.n += 1;
    } else buckets.set(key, { r, g, b, n: 1 });
  }
  const ranked = [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .map((c) => ({ r: c.r / c.n, g: c.g / c.n, b: c.b / c.n }));
  const chosen: { r: number; g: number; b: number }[] = [];
  for (const minDistance of [70, 40, 0]) {
    for (const c of ranked) {
      if (chosen.length >= count) break;
      if (chosen.includes(c)) continue;
      const distinct = chosen.every(
        (o) => Math.hypot(o.r - c.r, o.g - c.g, o.b - c.b) > minDistance,
      );
      if (distinct) chosen.push(c);
    }
  }
  return chosen.map((c) => toHex(c.r, c.g, c.b));
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("unreadable image"));
    img.src = url;
  });
}

/** Shrinks an uploaded photo so it can be kept on the device, and reads its colours. Browser only. */
export async function processPhoto(file: File): Promise<{ src: string; palette: string[] }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/jpeg", 0.7);

    const small = document.createElement("canvas");
    small.width = 48;
    small.height = 48;
    const sctx = small.getContext("2d");
    if (!sctx) throw new Error("no canvas");
    sctx.drawImage(img, 0, 0, 48, 48);
    const palette = extractPalette(sctx.getImageData(0, 0, 48, 48).data);
    return { src, palette };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Cake design vocabulary shared by the Design Studio, the preview and My Creations.

export const SHAPES = [
  { id: "round", label: "Round", note: "The timeless classic" },
  { id: "square", label: "Square", note: "Crisp, architectural lines" },
  { id: "heart", label: "Heart", note: "Vintage romance" },
  { id: "rectangle", label: "Rectangle", note: "Long, elegant and generous" },
] as const;

export const FLAVORS = [
  {
    id: "vanilla",
    label: "Madagascar Vanilla",
    note: "Vanilla bean sponge, crème mousseline",
    sponge: "#f0dcae",
    filling: "#fff6e2",
  },
  {
    id: "chocolate",
    label: "Dark Chocolate",
    note: "70% cocoa sponge, whipped ganache",
    sponge: "#4d2b1d",
    filling: "#2a1610",
  },
  {
    id: "red-velvet",
    label: "Red Velvet",
    note: "Cocoa velvet, vanilla cream cheese",
    sponge: "#8c1f2c",
    filling: "#fbf2e4",
  },
  {
    id: "pistachio",
    label: "Pistachio & Rose",
    note: "Sicilian pistachio, rose cream",
    sponge: "#b7c287",
    filling: "#f2c6cd",
  },
  {
    id: "lemon",
    label: "Lemon & Elderflower",
    note: "Lemon sponge, elderflower curd",
    sponge: "#f3df88",
    filling: "#fff9d6",
  },
  {
    id: "earl-grey",
    label: "Earl Grey & Lavender",
    note: "Bergamot sponge, lavender cream",
    sponge: "#cdb699",
    filling: "#d8cbe9",
  },
  {
    id: "caramel",
    label: "Salted Caramel",
    note: "Brown butter sponge, fleur de sel",
    sponge: "#c88e4f",
    filling: "#e9c68f",
  },
  {
    id: "raspberry",
    label: "Raspberry & Champagne",
    note: "Champagne sponge, raspberry coulis",
    sponge: "#efd8be",
    filling: "#c0375a",
  },
] as const;

export const FROSTINGS = [
  { id: "buttercream", label: "Silk Buttercream", note: "Soft, matte and velvety" },
  { id: "fondant", label: "Fondant", note: "Porcelain-smooth with a gentle sheen" },
  { id: "ganache", label: "Mirror Ganache", note: "High-gloss and dramatic" },
  { id: "naked", label: "Semi-Naked", note: "A sheer veil revealing the layers" },
] as const;

export const PIPINGS = [
  { id: "none", label: "None", note: "Unadorned edges" },
  { id: "shell", label: "Shell Border", note: "Classic piped shells at each base" },
  { id: "pearls", label: "Pearl Border", note: "A string of piped pearls" },
  { id: "rope", label: "Rope Border", note: "A twisted cord at each base" },
  { id: "ruffle", label: "Ruffles", note: "Frilled, fluttering edges" },
  { id: "rosettes", label: "Rosettes", note: "Swirled crowns on every tier" },
  { id: "lambeth", label: "Lambeth Swags", note: "Vintage over-piped garlands" },
  { id: "scallop", label: "Scalloped Edges", note: "Soft draped half-moons" },
  { id: "beaded", label: "Beaded Border", note: "Fine beads at the base and the top edge" },
  { id: "dots", label: "Swiss Dots", note: "Tiny piped dots across each tier" },
] as const;

export const FLOWERS = [
  { id: "none", label: "None", note: "No florals" },
  { id: "rose", label: "Garden Roses", note: "Full, spiralled blooms" },
  { id: "peony", label: "Peonies", note: "Lavish and ruffled" },
  { id: "anemone", label: "Anemones", note: "Graphic dark centres" },
  { id: "meadow", label: "Wild Meadow", note: "Scattered petite blossoms" },
] as const;

export const PLACEMENTS = [
  { id: "crown", label: "Crown", note: "Gathered on top" },
  { id: "cascade", label: "Cascade", note: "Tumbling down the tiers" },
  { id: "base", label: "Garland", note: "Nestled around the base" },
] as const;

export const RIBBONS = [
  { id: "none", label: "None", note: "No ribbon" },
  { id: "satin", label: "Satin Band", note: "A luminous band on each tier" },
  { id: "velvet", label: "Velvet Band", note: "Deep, matte and plush" },
  { id: "bow", label: "Satin Bow", note: "Bands finished with a bow" },
  { id: "bows", label: "Multiple Bows", note: "A bow on every tier" },
] as const;

export const TEXTURES = [
  { id: "smooth", label: "Smooth", note: "Flawless and clean" },
  { id: "combed", label: "Combed", note: "Fine horizontal ridges" },
  { id: "pleated", label: "Pleated", note: "Vertical fluting" },
  { id: "palette", label: "Palette Knife", note: "Painterly strokes" },
  { id: "ruffle", label: "Ruffled", note: "Soft rippling waves" },
  { id: "stucco", label: "Stone Stucco", note: "Speckled and organic" },
] as const;

export const DECORATIONS = [
  { id: "gold-leaf", label: "Gold Leaf", note: "Hand-applied flecks" },
  { id: "sugar-pearls", label: "Sugar Pearls", note: "Scattered dragées" },
  { id: "drip", label: "Chocolate Drip", note: "Poured over the top tier" },
  { id: "berries", label: "Fresh Berries", note: "Piled at the crown" },
  { id: "macarons", label: "Macarons", note: "A trio on top" },
] as const;

export const FROSTING_COLORS = [
  { label: "Ivory", hex: "#f6eedd" },
  { label: "Champagne", hex: "#e8d3ae" },
  { label: "Blush", hex: "#efcdc8" },
  { label: "Dusty Rose", hex: "#cf9a9d" },
  { label: "Burgundy", hex: "#5a1626" },
  { label: "Sage", hex: "#b4bfa2" },
  { label: "French Blue", hex: "#a9bbd0" },
  { label: "Lilac", hex: "#cdbfdc" },
  { label: "Cocoa", hex: "#5b3a2b" },
  { label: "Noir", hex: "#231a1c" },
] as const;

export const ACCENT_COLORS = [
  { label: "Ivory", hex: "#fbf5e8" },
  { label: "Antique Gold", hex: "#c9a45c" },
  { label: "Burgundy", hex: "#5a1626" },
  { label: "Blush", hex: "#efcdc8" },
  { label: "Dusty Rose", hex: "#c98a90" },
  { label: "Sage", hex: "#8f9d7c" },
  { label: "French Blue", hex: "#7f97b5" },
  { label: "Noir", hex: "#231a1c" },
] as const;

export type ShapeId = (typeof SHAPES)[number]["id"];
export type FlavorId = (typeof FLAVORS)[number]["id"];
export type FrostingId = (typeof FROSTINGS)[number]["id"];
export type PipingId = (typeof PIPINGS)[number]["id"];
export type FlowerId = (typeof FLOWERS)[number]["id"];
export type PlacementId = (typeof PLACEMENTS)[number]["id"];
export type RibbonId = (typeof RIBBONS)[number]["id"];
export type TextureId = (typeof TEXTURES)[number]["id"];
export type DecorationId = (typeof DECORATIONS)[number]["id"];

export const MAX_TIERS = 5;

export interface CakeDesign {
  shape: ShapeId;
  tiers: number;
  /** One flavour per tier, base tier first. */
  flavors: FlavorId[];
  frosting: FrostingId;
  color: string;
  accent: string;
  bloom: string;
  piping: PipingId;
  flowers: FlowerId;
  placement: PlacementId;
  ribbon: RibbonId;
  texture: TextureId;
  decorations: DecorationId[];
}

export const DEFAULT_DESIGN: CakeDesign = {
  shape: "round",
  tiers: 3,
  flavors: ["vanilla", "vanilla", "vanilla"],
  frosting: "buttercream",
  color: "#f6eedd",
  accent: "#fbf5e8",
  bloom: "#5a1626",
  piping: "lambeth",
  flowers: "rose",
  placement: "cascade",
  ribbon: "none",
  texture: "smooth",
  decorations: ["gold-leaf"],
};

export const ROMAN = ["I", "II", "III", "IV", "V"] as const;

type Named = { readonly id: string; readonly label: string };

export function labelOf(list: readonly Named[], id: string): string {
  return list.find((o) => o.id === id)?.label ?? id;
}

export function colorName(hex: string): string {
  const all = [...FROSTING_COLORS, ...ACCENT_COLORS];
  return (
    all.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.label ??
    `Bespoke ${hex.toUpperCase()}`
  );
}

/** Changes the tier count, keeping existing flavours and repeating the top one for new tiers. */
export function withTiers(design: CakeDesign, tiers: number): CakeDesign {
  const n = Math.min(MAX_TIERS, Math.max(1, Math.round(tiers)));
  const last = design.flavors[design.flavors.length - 1] ?? "vanilla";
  const flavors = Array.from({ length: n }, (_, i) => design.flavors[i] ?? last);
  return { ...design, tiers: n, flavors };
}

const HEX = /^#[0-9a-f]{6}$/i;

function pick<T extends string>(
  list: readonly { readonly id: T }[],
  value: unknown,
  fallback: T,
): T {
  return list.some((o) => o.id === value) ? (value as T) : fallback;
}

/** Repairs a design read from device storage so the preview never receives unknown values. */
export function normalizeDesign(raw: unknown): CakeDesign {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_DESIGN;
  const hex = (v: unknown, fb: string) => (typeof v === "string" && HEX.test(v) ? v : fb);
  const rawFlavors = Array.isArray(r["flavors"]) ? (r["flavors"] as unknown[]) : [];
  const rawDecor = Array.isArray(r["decorations"])
    ? (r["decorations"] as unknown[])
    : d.decorations;
  const base: CakeDesign = {
    shape: pick(SHAPES, r["shape"], d.shape),
    tiers: typeof r["tiers"] === "number" ? r["tiers"] : d.tiers,
    flavors: rawFlavors.map((f) => pick(FLAVORS, f, "vanilla")),
    frosting: pick(FROSTINGS, r["frosting"], d.frosting),
    color: hex(r["color"], d.color),
    accent: hex(r["accent"], d.accent),
    bloom: hex(r["bloom"], d.bloom),
    piping: pick(PIPINGS, r["piping"], d.piping),
    flowers: pick(FLOWERS, r["flowers"], d.flowers),
    placement: pick(PLACEMENTS, r["placement"], d.placement),
    ribbon: pick(RIBBONS, r["ribbon"], d.ribbon),
    texture: pick(TEXTURES, r["texture"], d.texture),
    decorations: DECORATIONS.map((o) => o.id).filter((id) => rawDecor.includes(id)),
  };
  return withTiers(base, base.tiers);
}

export function describeDesign(design: CakeDesign): { label: string; value: string }[] {
  const same = design.flavors.every((f) => f === design.flavors[0]);
  const flavour = same
    ? labelOf(FLAVORS, design.flavors[0] ?? "vanilla")
    : design.flavors.map((f, i) => `${ROMAN[i] ?? i + 1}. ${labelOf(FLAVORS, f)}`).join(" · ");
  return [
    { label: "Shape", value: labelOf(SHAPES, design.shape) },
    { label: "Tiers", value: design.tiers === 1 ? "Single tier" : `${design.tiers} tiers` },
    { label: "Flavour", value: flavour },
    {
      label: "Frosting",
      value: `${labelOf(FROSTINGS, design.frosting)} in ${colorName(design.color)}`,
    },
    { label: "Texture", value: labelOf(TEXTURES, design.texture) },
    {
      label: "Piping & borders",
      value:
        design.piping === "none"
          ? "None"
          : `${labelOf(PIPINGS, design.piping)} in ${colorName(design.accent)}`,
    },
    {
      label: "Ribbon",
      value:
        design.ribbon === "none"
          ? "None"
          : `${labelOf(RIBBONS, design.ribbon)} in ${colorName(design.accent)}`,
    },
    {
      label: "Flowers",
      value:
        design.flowers === "none"
          ? "None"
          : `${labelOf(FLOWERS, design.flowers)} in ${colorName(design.bloom)}, ${labelOf(PLACEMENTS, design.placement).toLowerCase()}`,
    },
    {
      label: "Decorations",
      value: design.decorations.length
        ? design.decorations.map((d) => labelOf(DECORATIONS, d)).join(", ")
        : "None",
    },
  ];
}

export function briefText(name: string, design: CakeDesign): string {
  const lines = describeDesign(design).map((row) => `${row.label}: ${row.value}`);
  return [`${name} — a Caked design`, "", ...lines].join("\n");
}

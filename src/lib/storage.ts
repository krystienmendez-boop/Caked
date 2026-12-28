// Everything a visitor saves stays on their own device (browser storage). Call only in effects and handlers.
import { normalizeDesign, type CakeDesign } from "./cake";
import { isElementCategory, type BriefSent, type ElementCategoryId, type LabElement } from "./lab";
import { isPartnerTier, type PartnerTierId } from "./partners";

export interface Creation {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  design: CakeDesign;
  /** The inspiration brief this design was made from, if it came from the Inspiration Lab. */
  brief?: LabDraft;
}

export interface BoardPhoto {
  id: string;
  src: string;
  palette: string[];
}

export interface Board {
  id: string;
  name: string;
  createdAt: number;
  photos: BoardPhoto[];
  /** Colours picked from the photos, in the order chosen. */
  picks: string[];
  /** Details cut out of the photos. */
  elements: LabElement[];
  /** The design summary once the visitor has edited it; null while it follows the selections. */
  summary: string | null;
  /** The visitor's own written creative direction. */
  direction: string;
  tiers: number;
}

export type LabDraft = Pick<
  Board,
  "photos" | "picks" | "elements" | "summary" | "direction" | "tiers"
>;

const KEYS = {
  creations: "cake-atelier.creations",
  boards: "cake-atelier.boards",
  draft: "cake-atelier.studio-draft",
  lab: "cake-atelier.lab-draft",
  link: "cake-atelier.lab-link",
  partners: "cake-atelier.partner-applications",
} as const;

export interface PartnerApplication {
  id: string;
  createdAt: number;
  bakeryName: string;
  presence: string;
  cityState: string;
  email: string;
  tier: PartnerTierId;
}

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

/** Returns false when the device has no room left. */
function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];

function labState(raw: unknown): LabDraft {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = (v: unknown) =>
    Array.isArray(v) ? (v as Record<string, unknown>[]).filter(Boolean) : [];
  const photos = list(r["photos"])
    .filter((p) => typeof p["id"] === "string" && typeof p["src"] === "string")
    .map((p) => ({
      id: p["id"] as string,
      src: p["src"] as string,
      palette: strings(p["palette"]),
    }));
  const elements = list(r["elements"])
    .filter(
      (e) =>
        typeof e["id"] === "string" &&
        typeof e["src"] === "string" &&
        isElementCategory(e["category"]),
    )
    .filter((e) => photos.some((p) => p.id === e["photoId"]))
    .map((e) => ({
      id: e["id"] as string,
      photoId: e["photoId"] as string,
      category: e["category"] as ElementCategoryId,
      src: e["src"] as string,
      note: typeof e["note"] === "string" ? e["note"] : "",
    }));
  return {
    photos,
    picks: strings(r["picks"]),
    elements,
    summary: typeof r["summary"] === "string" ? r["summary"] : null,
    direction: typeof r["direction"] === "string" ? r["direction"] : "",
    tiers: typeof r["tiers"] === "number" ? r["tiers"] : 2,
  };
}

export const hasBrief = (b: LabDraft | null | undefined): b is LabDraft =>
  !!b && (b.photos.length > 0 || b.direction.trim().length > 0);

export function loadCreations(): Creation[] {
  const raw = read(KEYS.creations);
  if (!Array.isArray(raw)) return [];
  return (raw as Creation[])
    .filter((c) => c && typeof c.id === "string")
    .map(({ brief, ...c }) => ({
      ...c,
      design: normalizeDesign(c.design),
      ...(brief ? { brief: labState(brief) } : {}),
    }));
}
export const saveCreations = (list: Creation[]) => write(KEYS.creations, list);

export function loadBoards(): Board[] {
  const raw = read(KEYS.boards);
  if (!Array.isArray(raw)) return [];
  return (raw as Board[])
    .filter((b) => b && typeof b.id === "string")
    .map((b) => ({
      id: b.id,
      name: String(b.name ?? ""),
      createdAt: Number(b.createdAt) || 0,
      ...labState(b),
    }));
}
export const saveBoards = (list: Board[]) => write(KEYS.boards, list);

/** The Design Studio's work in progress, and the saved creation it belongs to (null for a new design). */
export function loadDraft(): { design: CakeDesign; owner: string | null } | null {
  const raw = read(KEYS.draft) as Record<string, unknown> | null;
  if (!raw || typeof raw !== "object") return null;
  if ("design" in raw)
    return {
      design: normalizeDesign(raw["design"]),
      owner: typeof raw["owner"] === "string" ? raw["owner"] : null,
    };
  return { design: normalizeDesign(raw), owner: null };
}
export const saveDraft = (design: CakeDesign, owner: string | null) =>
  write(KEYS.draft, { design, owner });

export const loadLabDraft = (): LabDraft => labState(read(KEYS.lab));
export const saveLabDraft = (draft: LabDraft) => write(KEYS.lab, draft);

/** Ties the Lab's current brief to the design open in the Studio, so both can be edited in turn. */
export interface LabLink {
  /** The saved creation the brief belongs to; null while the design is still unsaved. */
  creationId: string | null;
  /** What the Lab last handed over, so later Studio changes are not overwritten. */
  sent: BriefSent;
  /** True until the Studio has picked up the latest hand-over. */
  resume: boolean;
}
export function loadLink(): LabLink | null {
  const r = read(KEYS.link) as Record<string, unknown> | null;
  if (!r || typeof r !== "object") return null;
  const sent = (r["sent"] ?? {}) as Record<string, unknown>;
  return {
    creationId: typeof r["creationId"] === "string" ? r["creationId"] : null,
    sent: {
      picks: strings(sent["picks"]),
      tiers: typeof sent["tiers"] === "number" ? sent["tiers"] : 0,
    },
    resume: r["resume"] === true,
  };
}
export const saveLink = (link: LabLink | null) => write(KEYS.link, link);

export function loadPartnerApplications(): PartnerApplication[] {
  const raw = read(KEYS.partners);
  if (!Array.isArray(raw)) return [];
  return (raw as PartnerApplication[]).filter(
    (a) =>
      a &&
      typeof a.id === "string" &&
      typeof a.bakeryName === "string" &&
      typeof a.email === "string" &&
      isPartnerTier(a.tier),
  );
}
export const savePartnerApplications = (list: PartnerApplication[]) => write(KEYS.partners, list);

export const newId = () => crypto.randomUUID();

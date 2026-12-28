import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Minus, Plus, Rotate3d } from "lucide-react";
import { Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { btn } from "@/components/atelier";
import { CakePreview } from "@/components/cake-preview";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ACCENT_COLORS,
  DECORATIONS,
  DEFAULT_DESIGN,
  FLAVORS,
  FLOWERS,
  FROSTINGS,
  FROSTING_COLORS,
  MAX_TIERS,
  PIPINGS,
  PLACEMENTS,
  RIBBONS,
  ROMAN,
  SHAPES,
  TEXTURES,
  describeDesign,
  withTiers,
  type CakeDesign,
} from "@/lib/cake";
import { ELEMENT_CATEGORIES, STEP_ELEMENTS } from "@/lib/lab";
import {
  hasBrief,
  loadCreations,
  loadDraft,
  loadLabDraft,
  loadLink,
  newId,
  saveCreations,
  saveDraft,
  saveLabDraft,
  saveLink,
  type LabDraft,
} from "@/lib/storage";

// Loaded only when opened: its zoom library and 3D engine are for the browser.
const PerspectiveStudio = lazy(() => import("@/components/perspective-studio"));

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>): { id?: string } => {
    const id = search["id"];
    return typeof id === "string" && id ? { id } : {};
  },
  head: () => ({
    meta: [
      { title: "Design Studio — Caked" },
      {
        name: "description",
        content:
          "Compose a bespoke cake: choose the shape, tiers, flavours, frosting, colours, piping, flowers, ribbons, textures and decorations.",
      },
      { property: "og:title", content: "Design Studio — Caked" },
      {
        property: "og:description",
        content: "Compose a bespoke cake, detail by detail, with a live preview.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Studio,
});

const STEPS = [
  { id: "shape", label: "Shape" },
  { id: "tiers", label: "Tiers" },
  { id: "flavour", label: "Flavour" },
  { id: "frosting", label: "Frosting" },
  { id: "colour", label: "Colour" },
  { id: "piping", label: "Piping & Borders" },
  { id: "flowers", label: "Flowers" },
  { id: "ribbon", label: "Ribbon" },
  { id: "texture", label: "Texture" },
  { id: "details", label: "Decorations" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

function Studio() {
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [design, setDesign] = useState<CakeDesign>(DEFAULT_DESIGN);
  const [name, setName] = useState("");
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<StepId>("shape");
  const [flavourTier, setFlavourTier] = useState<number | "all">("all");
  const [saving, setSaving] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [inspecting, setInspecting] = useState(false);
  const [brief, setBrief] = useState<LabDraft | null>(null);
  const go = useNavigate();

  useEffect(() => {
    const draft = loadDraft();
    const found = id ? loadCreations().find((c) => c.id === id) : undefined;
    if (found) {
      // Work in progress on this creation (for example, a brief just sent from the Lab) comes first.
      setDesign(draft && draft.owner === found.id ? draft.design : found.design);
      setName(found.name);
    } else if (draft) {
      setDesign(draft.design);
    }
    const link = loadLink();
    if (link && link.creationId === (found?.id ?? null)) {
      const live = loadLabDraft();
      setBrief(hasBrief(live) ? live : null);
      if (link.resume) {
        saveLink({ ...link, resume: false });
        toast.success("Your inspiration brief is in the Design Studio.");
      }
    } else {
      setBrief(found?.brief ?? null);
    }
    setReady(true);
  }, [id]);

  useEffect(() => {
    if (ready) saveDraft(design, id ?? null);
  }, [design, ready, id]);

  /** Opens the brief in the Lab; the design here is kept and updated when the brief is sent back. */
  const editInspiration = () => {
    if (!brief) return;
    const ok =
      saveLabDraft(brief) &&
      saveLink({
        creationId: id ?? null,
        sent: { picks: brief.picks, tiers: brief.tiers },
        resume: false,
      });
    if (!ok) {
      toast.error("Your device has no room left to open this brief.");
      return;
    }
    void go({ to: "/lab" });
  };

  const set = (patch: Partial<CakeDesign>) => setDesign((d) => ({ ...d, ...patch }));
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const prev = STEPS[stepIndex - 1];
  const next = STEPS[stepIndex + 1];

  const startOver = () => {
    setDesign(DEFAULT_DESIGN);
    setName("");
    setStep("shape");
    setFlavourTier("all");
    setBrief(null);
    saveLink(null);
    if (id) void navigate({ to: ".", search: {} });
  };

  const openSave = () => {
    setDraftName(name);
    setSaving(true);
  };

  /** `asNew` keeps the original creation untouched and saves this version beside it. */
  const confirmSave = (asNew = false) => {
    const finalName = draftName.trim() || "Untitled composition";
    const list = loadCreations();
    const now = Date.now();
    const existing = id && !asNew ? list.find((c) => c.id === id) : undefined;
    const savedId = existing?.id ?? newId();
    const kept = brief ? { brief } : {};
    const updated = existing
      ? list.map(({ brief: _old, ...c }) =>
          c.id === savedId
            ? { ...c, name: finalName, design, updatedAt: now, ...kept }
            : { ...c, ...(_old ? { brief: _old } : {}) },
        )
      : [
          { id: savedId, name: finalName, design, createdAt: now, updatedAt: now, ...kept },
          ...list,
        ];
    if (!saveCreations(updated)) {
      toast.error("Your device has no room left to save this design.");
      return;
    }
    setName(finalName);
    setSaving(false);
    toast.success(`“${finalName}” is in My Creations`);
    const link = loadLink();
    if (link && link.creationId === (id ?? null)) saveLink({ ...link, creationId: savedId });
    saveDraft(design, savedId);
    if (!existing) void navigate({ to: ".", search: { id: savedId }, replace: true });
  };

  const setFlavour = (flavour: CakeDesign["flavors"][number]) =>
    setDesign((d) => ({
      ...d,
      flavors: d.flavors.map((f, i) => (flavourTier === "all" || flavourTier === i ? flavour : f)),
    }));
  const flavourSelected = (flavour: string) =>
    flavourTier === "all"
      ? design.flavors.every((f) => f === flavour)
      : design.flavors[flavourTier] === flavour;
  const toggleDecoration = (d: CakeDesign["decorations"][number]) =>
    set({
      decorations: design.decorations.includes(d)
        ? design.decorations.filter((x) => x !== d)
        : [...design.decorations, d],
    });

  const fromPhotos = (brief?.picks ?? []).map((hex) => ({
    label: `From your photographs ${hex}`,
    hex,
  }));

  return (
    <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:gap-12 lg:px-10 lg:py-10">
      {/* Preview */}
      <div className="sticky top-[5.5rem] z-20 border-b border-border bg-background lg:top-[7.75rem] lg:self-start lg:border lg:border-border">
        <div className="niche relative">
          <div className="flex items-start justify-between gap-4 px-5 pt-4">
            <div className="min-w-0">
              <p className="eyebrow text-gold-deep">Design Studio</p>
              <h1 className="truncate text-2xl italic leading-tight text-primary">
                {name || "Untitled composition"}
              </h1>
            </div>
            <button
              type="button"
              onClick={startOver}
              className="eyebrow shrink-0 pt-1 text-muted-foreground hover:text-primary"
            >
              Start over
            </button>
          </div>
          <CakePreview
            design={design}
            className="mx-auto h-[32svh] max-h-80 min-h-48 w-full lg:h-[56vh] lg:max-h-none"
          />
          <button
            type="button"
            onClick={() => setInspecting(true)}
            className="eyebrow absolute bottom-3 right-3 flex h-10 items-center gap-2 border border-primary/30 bg-background/90 px-3 text-primary backdrop-blur-sm hover:border-primary"
          >
            <Rotate3d aria-hidden strokeWidth={1.25} className="size-4" />
            View in 3D
          </button>
        </div>
        <div className="hidden items-center justify-between gap-4 border-t border-border px-5 py-4 lg:flex">
          <p className="text-sm text-muted-foreground">Saved to this device, in My Creations.</p>
          <button type="button" onClick={openSave} className={btn({ variant: "solid" })}>
            {id ? "Save changes" : "Save creation"}
          </button>
        </div>
      </div>

      {/* Options */}
      <div className="min-w-0 pb-10">
        <nav
          aria-label="Design steps"
          className="no-scrollbar flex gap-6 overflow-x-auto border-b border-border px-5 lg:flex-wrap lg:gap-x-6 lg:gap-y-1 lg:px-0"
        >
          {STEPS.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-current={s.id === step ? "step" : undefined}
              onClick={() => setStep(s.id)}
              className={`shrink-0 border-b-2 py-3.5 text-left transition-colors ${
                s.id === step
                  ? "border-gold text-primary"
                  : "border-transparent text-muted-foreground hover:text-primary"
              }`}
            >
              <span className="mr-1.5 font-display text-sm italic text-gold-deep">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="eyebrow">{s.label}</span>
            </button>
          ))}
        </nav>

        {brief && (
          <section
            aria-label="Your inspiration"
            className="border-b border-border bg-secondary/60 px-5 py-5 lg:px-5"
          >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="eyebrow text-gold-deep">Your inspiration</p>
              <button
                type="button"
                onClick={editInspiration}
                className="eyebrow h-10 text-primary underline underline-offset-4"
              >
                Edit in the Lab
              </button>
            </div>
            <ul className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
              {brief.photos.map((p, i) => (
                <li key={p.id} className="shrink-0">
                  <img
                    src={p.src}
                    alt={`Reference ${ROMAN[i] ?? ""}`}
                    className="size-16 object-cover"
                  />
                </li>
              ))}
            </ul>
            {(brief.direction.trim() || brief.summary?.trim()) && (
              <p className="mt-3 line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-foreground">
                {brief.direction.trim() || brief.summary}
              </p>
            )}
          </section>
        )}

        <div className="px-5 pt-7 lg:px-0">
          <Borrowed brief={brief} step={step} />
          {step === "shape" && (
            <Panel title="Choose a silhouette" text="The form sets the mood of the whole cake.">
              <Grid>
                {SHAPES.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.shape === o.id}
                    onClick={() => set({ shape: o.id })}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "tiers" && (
            <Panel
              title="How many tiers?"
              text="From an intimate single tier to a five-tier showpiece."
            >
              <div className="flex items-center justify-center gap-8 border border-border bg-card py-8">
                <button
                  type="button"
                  aria-label="Remove a tier"
                  disabled={design.tiers <= 1}
                  onClick={() => setDesign((d) => withTiers(d, d.tiers - 1))}
                  className="flex size-12 items-center justify-center border border-primary/35 text-primary disabled:opacity-30"
                >
                  <Minus aria-hidden strokeWidth={1.25} className="size-5" />
                </button>
                <p className="w-24 text-center" aria-live="polite">
                  <span className="block font-display text-6xl leading-none text-primary">
                    {design.tiers}
                  </span>
                  <span className="eyebrow mt-2 block text-muted-foreground">
                    {design.tiers === 1 ? "Tier" : "Tiers"}
                  </span>
                </p>
                <button
                  type="button"
                  aria-label="Add a tier"
                  disabled={design.tiers >= MAX_TIERS}
                  onClick={() => setDesign((d) => withTiers(d, d.tiers + 1))}
                  className="flex size-12 items-center justify-center border border-primary/35 text-primary disabled:opacity-30"
                >
                  <Plus aria-hidden strokeWidth={1.25} className="size-5" />
                </button>
              </div>
            </Panel>
          )}

          {step === "flavour" && (
            <Panel
              title="Select the flavours"
              text="One flavour throughout, or a different one for each tier."
            >
              {design.tiers > 1 && (
                <div className="no-scrollbar -mx-5 mb-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
                  <Pill selected={flavourTier === "all"} onClick={() => setFlavourTier("all")}>
                    All tiers
                  </Pill>
                  {design.flavors.map((_, i) => (
                    <Pill key={i} selected={flavourTier === i} onClick={() => setFlavourTier(i)}>
                      Tier {ROMAN[i]}
                      {i === 0 ? " · base" : i === design.tiers - 1 ? " · top" : ""}
                    </Pill>
                  ))}
                </div>
              )}
              <Grid>
                {FLAVORS.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={flavourSelected(o.id)}
                    onClick={() => setFlavour(o.id)}
                    lead={
                      <span
                        aria-hidden
                        className="flex size-9 shrink-0 flex-col overflow-hidden rounded-full border border-border"
                      >
                        <span className="flex-1" style={{ background: o.sponge }} />
                        <span className="h-1.5" style={{ background: o.filling }} />
                        <span className="flex-1" style={{ background: o.sponge }} />
                      </span>
                    }
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "frosting" && (
            <Panel title="Dress it in frosting" text="The finish that everything else sits upon.">
              <Grid>
                {FROSTINGS.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.frosting === o.id}
                    onClick={() => set({ frosting: o.id })}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "colour" && (
            <Panel
              title="Set the palette"
              text="A shade for the frosting, one for piping and ribbon, one for the flowers."
            >
              <Swatches
                legend="Frosting"
                colors={[...fromPhotos, ...FROSTING_COLORS]}
                value={design.color}
                onChange={(color) => set({ color })}
              />
              <Swatches
                legend="Piping & ribbon"
                colors={[...fromPhotos, ...ACCENT_COLORS]}
                value={design.accent}
                onChange={(accent) => set({ accent })}
              />
              <Swatches
                legend="Flowers"
                colors={[...fromPhotos, ...ACCENT_COLORS.slice(2), ...FROSTING_COLORS.slice(0, 1)]}
                value={design.bloom}
                onChange={(bloom) => set({ bloom })}
              />
            </Panel>
          )}

          {step === "piping" && (
            <Panel
              title="Piping & borders"
              text="One technique for every tier, piped in your piping & ribbon shade."
            >
              <Grid>
                {PIPINGS.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.piping === o.id}
                    onClick={() => set({ piping: o.id })}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "flowers" && (
            <Panel title="Add flowers" text="Choose the bloom, then where it gathers.">
              <Grid>
                {FLOWERS.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.flowers === o.id}
                    onClick={() => set({ flowers: o.id })}
                  />
                ))}
              </Grid>
              {design.flowers !== "none" && (
                <fieldset className="mt-7">
                  <legend className="eyebrow mb-3 text-gold-deep">Arrangement</legend>
                  <div className="flex flex-wrap gap-2">
                    {PLACEMENTS.map((o) => (
                      <Pill
                        key={o.id}
                        selected={design.placement === o.id}
                        onClick={() => set({ placement: o.id })}
                      >
                        {o.label}
                      </Pill>
                    ))}
                  </div>
                </fieldset>
              )}
            </Panel>
          )}

          {step === "ribbon" && (
            <Panel title="Tie a ribbon" text="Wrapped at the foot of every tier.">
              <Grid>
                {RIBBONS.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.ribbon === o.id}
                    onClick={() => set({ ribbon: o.id })}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "texture" && (
            <Panel title="Surface texture" text="How the frosting is worked by the palette knife.">
              <Grid>
                {TEXTURES.map((o) => (
                  <Choice
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    selected={design.texture === o.id}
                    onClick={() => set({ texture: o.id })}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          {step === "details" && (
            <Panel title="Finishing touches" text="Select as many as you wish.">
              <Grid>
                {DECORATIONS.map((o) => (
                  <Choice
                    key={o.id}
                    multi
                    label={o.label}
                    note={o.note}
                    selected={design.decorations.includes(o.id)}
                    onClick={() => toggleDecoration(o.id)}
                  />
                ))}
              </Grid>
            </Panel>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            {prev ? (
              <button
                type="button"
                onClick={() => setStep(prev.id)}
                className={btn({ variant: "quiet", className: "px-0" })}
              >
                ← {prev.label}
              </button>
            ) : (
              <span />
            )}
            {next ? (
              <button
                type="button"
                onClick={() => setStep(next.id)}
                className={btn({ variant: "outline" })}
              >
                Next · {next.label}
              </button>
            ) : (
              <button type="button" onClick={openSave} className={btn({ variant: "gold" })}>
                {id ? "Save changes" : "Save creation"}
              </button>
            )}
          </div>

          <section className="mt-12 border-t border-gold pt-7">
            <p className="eyebrow text-gold-deep">The composition</p>
            <dl className="mt-4 divide-y divide-border">
              {describeDesign(design).map((row) => (
                <div key={row.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3 py-3">
                  <dt className="eyebrow pt-1 text-muted-foreground">{row.label}</dt>
                  <dd className="font-display text-lg leading-snug text-primary">{row.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:hidden">
              <button type="button" onClick={openSave} className={btn({ variant: "solid" })}>
                {id ? "Save changes" : "Save creation"}
              </button>
              <Link to="/creations" className={btn({ variant: "outline" })}>
                View My Creations
              </Link>
            </div>
          </section>
        </div>
      </div>

      {inspecting && (
        <Suspense fallback={null}>
          <PerspectiveStudio
            design={design}
            name={name || "Untitled composition"}
            photos={brief?.photos ?? []}
            onClose={() => setInspecting(false)}
          />
        </Suspense>
      )}

      <Dialog open={saving} onOpenChange={setSaving}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-3xl font-medium text-primary">
              Name your creation
            </DialogTitle>
            <DialogDescription>
              {id
                ? "Save your changes, or keep the original and save this version as a new design."
                : "It will be kept in My Creations on this device, with its inspiration."}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmSave();
            }}
          >
            <label className="block">
              <span className="eyebrow text-muted-foreground">Name</span>
              <input
                autoFocus
                value={draftName}
                maxLength={60}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Untitled composition"
                className="mt-2 h-12 w-full border border-input bg-card px-4 font-display text-xl text-primary placeholder:text-muted-foreground/60 focus-visible:outline-2 focus-visible:outline-ring"
              />
            </label>
            <DialogFooter className="mt-6 flex-col gap-2 sm:flex-col sm:space-x-0">
              <button type="submit" className={btn({ variant: "solid", className: "w-full" })}>
                {id ? "Save changes" : "Save to My Creations"}
              </button>
              {id && (
                <button
                  type="button"
                  onClick={() => confirmSave(true)}
                  className={btn({ variant: "outline", className: "w-full" })}
                >
                  Save as a new design
                </button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The details saved from the visitor's photographs that belong to the current step, shown for reference. */
function Borrowed({ brief, step }: { brief: LabDraft | null; step: string }) {
  const wanted = STEP_ELEMENTS[step] ?? [];
  const list = (brief?.elements ?? []).filter((el) => wanted.includes(el.category));
  if (!list.length) return null;
  return (
    <aside className="mb-7 border border-gold/60 bg-card p-4">
      <p className="eyebrow text-gold-deep">From your inspiration — match these below</p>
      <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto">
        {list.map((el) => {
          const label = ELEMENT_CATEGORIES.find((c) => c.id === el.category)?.label ?? "";
          return (
            <li key={el.id} className="w-24 shrink-0">
              <div className="niche flex size-24 items-center justify-center border border-border p-1.5">
                <img
                  src={el.src}
                  alt={`${label} detail you saved`}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p className="mt-1.5 text-xs leading-snug text-muted-foreground">
                {el.note.trim() || label}
              </p>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

function Panel({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-3xl text-primary">{title}</h2>
      <p className="mb-6 mt-1.5 text-muted-foreground">{text}</p>
      {children}
    </section>
  );
}

const Grid = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-3">{children}</div>
);

function Choice({
  label,
  note,
  selected,
  onClick,
  lead,
  multi,
}: {
  label: string;
  note: string;
  selected: boolean;
  onClick: () => void;
  lead?: ReactNode;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onClick}
      className={`relative flex min-h-24 flex-col items-start gap-2 border p-4 text-left transition-colors ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card hover:border-gold"
      }`}
    >
      {selected && (
        <Check aria-hidden strokeWidth={1.5} className="absolute right-3 top-3 size-4 text-gold" />
      )}
      {lead}
      <span className="pr-5 font-display text-xl leading-tight">{label}</span>
      <span
        className={`text-xs leading-snug ${selected ? "text-primary-foreground/75" : "text-muted-foreground"}`}
      >
        {note}
      </span>
    </button>
  );
}

function Pill({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-10 shrink-0 border px-4 text-[0.68rem] uppercase tracking-[0.18em] transition-colors ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground hover:border-gold"
      }`}
    >
      {children}
    </button>
  );
}

function Swatches({
  legend,
  colors,
  value,
  onChange,
}: {
  legend: string;
  colors: readonly { label: string; hex: string }[];
  value: string;
  onChange: (hex: string) => void;
}) {
  const bespoke = !colors.some((c) => c.hex.toLowerCase() === value.toLowerCase());
  return (
    <fieldset className="mb-8">
      <legend className="eyebrow mb-3 text-gold-deep">{legend}</legend>
      <div className="flex flex-wrap gap-3">
        {colors.map((c) => {
          const selected = c.hex.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={c.hex}
              type="button"
              aria-label={c.label}
              aria-pressed={selected}
              title={c.label}
              onClick={() => onChange(c.hex)}
              className={`size-11 rounded-full border border-foreground/15 outline-offset-2 transition-shadow ${
                selected ? "outline-2 outline-gold-deep" : "outline-0"
              }`}
              style={{ background: c.hex }}
            />
          );
        })}
        <label
          title="Bespoke shade"
          className={`relative flex size-11 cursor-pointer items-center justify-center rounded-full border border-dashed border-primary/50 text-primary outline-offset-2 ${
            bespoke ? "outline-2 outline-gold-deep" : ""
          }`}
          style={bespoke ? { background: value } : undefined}
        >
          {!bespoke && <Plus aria-hidden strokeWidth={1.25} className="size-4" />}
          <span className="sr-only">Bespoke {legend.toLowerCase()} shade</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
      </div>
    </fieldset>
  );
}

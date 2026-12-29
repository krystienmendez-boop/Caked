import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { PageIntro, btn } from "@/components/atelier";
import { DetailSelector } from "@/components/detail-selector";
import { DEFAULT_DESIGN, MAX_TIERS, ROMAN } from "@/lib/cake";
import {
  ELEMENT_CATEGORIES,
  MAX_ELEMENTS,
  MAX_PHOTOS,
  MAX_PICKS,
  acceptPhotos,
  applyBrief,
  moveElement,
  processPhoto,
  writeSummary,
  type ElementCategoryId,
  type LabElement,
} from "@/lib/lab";
import { elementNotes } from "@/lib/notes";
import {
  loadBoards,
  loadCreations,
  loadDraft,
  loadLabDraft,
  loadLink,
  newId,
  saveBoards,
  saveDraft,
  saveLabDraft,
  saveLink,
  type BoardPhoto,
} from "@/lib/storage";

export const Route = createFileRoute("/lab")({
  head: () => ({
    meta: [
      { title: "Inspiration Lab — Caked" },
      {
        name: "description",
        content:
          "Upload up to five cake photographs, tap or trace the details you love, write your brief and send it to the Design Studio.",
      },
      { property: "og:title", content: "Inspiration Lab — Caked" },
      {
        property: "og:description",
        content: "Select details inside your own photographs and turn them into one cake design.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lab,
});

const PICK_ROLES = ["Frosting", "Piping & ribbon", "Flowers"] as const;

function Lab() {
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<BoardPhoto[]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [elements, setElements] = useState<LabElement[]>([]);
  const [summary, setSummary] = useState<string | null>(null);
  const [direction, setDirection] = useState("");
  const [tiers, setTiers] = useState(2);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [briefName, setBriefName] = useState("");
  const [linked, setLinked] = useState(false);
  /** The photograph open for selecting, and the element being replaced, if any. */
  const [selecting, setSelecting] = useState<{ photoId: string; replace?: LabElement } | null>(
    null,
  );

  useEffect(() => {
    const draft = loadLabDraft();
    setPhotos(draft.photos);
    setPicks(draft.picks);
    setElements(draft.elements);
    setSummary(draft.summary);
    setDirection(draft.direction);
    setTiers(draft.tiers);
    setLinked(loadLink() !== null);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    if (!saveLabDraft({ photos, picks, elements, summary, direction, tiers })) {
      toast.error("Your device has no room left. Remove a photograph or an older saved brief.");
    }
  }, [photos, picks, elements, summary, direction, tiers, ready]);

  const photoIds = photos.map((p) => p.id);
  const written = writeSummary({ elements, picks, tiers, photoIds });
  const refOf = (photoId: string) => `Reference ${ROMAN[photoIds.indexOf(photoId)] ?? ""}`;

  const onFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    if (!files.length) return;
    const { accepted, rejected } = acceptPhotos(photos.length, files.length);
    if (rejected > 0) {
      toast.message(
        `The Lab holds up to ${MAX_PHOTOS} photos — ${rejected} ${rejected === 1 ? "was" : "were"} left out.`,
      );
    }
    setBusy(true);
    const added: BoardPhoto[] = [];
    let unreadable = 0;
    for (const file of files.slice(0, accepted)) {
      try {
        added.push({ id: newId(), ...(await processPhoto(file)) });
      } catch {
        unreadable += 1;
      }
    }
    if (unreadable)
      toast.error(
        `${unreadable} ${unreadable === 1 ? "photo" : "photos"} could not be read. Try a JPG or PNG.`,
      );
    setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    setBusy(false);
  };

  const togglePick = (hex: string) =>
    setPicks((p) => {
      if (p.includes(hex)) return p.filter((x) => x !== hex);
      if (p.length >= MAX_PICKS) {
        toast.message(`Keep up to ${MAX_PICKS} colours — remove one first.`);
        return p;
      }
      return [...p, hex];
    });
  const removePhoto = (photo: BoardPhoto) => {
    const rest = photos.filter((p) => p.id !== photo.id);
    setPhotos(rest);
    setElements((list) => list.filter((el) => el.photoId !== photo.id));
    setPicks((p) => p.filter((hex) => rest.some((r) => r.palette.includes(hex))));
  };
  const openSelector = (photoId: string, replace?: LabElement) => {
    if (!replace && elements.length >= MAX_ELEMENTS) {
      toast.message(`The library holds up to ${MAX_ELEMENTS} details — remove one first.`);
      return;
    }
    setSelecting(replace ? { photoId, replace } : { photoId });
  };
  const saveDetail = (category: ElementCategoryId, src: string) => {
    if (!selecting) return;
    const { photoId, replace } = selecting;
    setElements((list) =>
      replace
        ? list.map((el) => (el.id === replace.id ? { ...el, photoId, category, src } : el))
        : [...list, { id: newId(), photoId, category, src, note: "" }],
    );
    setSelecting(null);
    toast.success(replace ? "Detail replaced" : "Detail saved to your Element Library");
  };
  const patchElement = (id: string, patch: Partial<LabElement>) =>
    setElements((list) => list.map((el) => (el.id === id ? { ...el, ...patch } : el)));

  const brief = () => ({ photos, picks, elements, summary, direction, tiers });

  const sendToStudio = () => {
    const link = loadLink();
    const creation = link?.creationId
      ? loadCreations().find((c) => c.id === link.creationId)
      : undefined;
    const draft = loadDraft();
    const owner = creation?.id ?? null;
    // Carry on from the design already open in the Studio, when it is the one this brief belongs to.
    const base =
      draft && draft.owner === owner ? draft.design : (creation?.design ?? DEFAULT_DESIGN);
    const sent = { picks, tiers };
    const ok =
      saveLabDraft(brief()) &&
      saveDraft(applyBrief(base, sent, link?.sent), owner) &&
      saveLink({ creationId: owner, sent, resume: true });
    if (!ok) {
      toast.error("Your device has no room left. Remove a photograph or an older saved brief.");
      return;
    }
    void navigate({ to: "/studio", search: owner ? { id: owner } : {} });
  };

  const saveBrief = () => {
    const name = briefName.trim() || "Untitled inspiration brief";
    const ok = saveBoards([
      { id: newId(), name, createdAt: Date.now(), ...brief() },
      ...loadBoards(),
    ]);
    if (!ok) {
      toast.error("Your device has no room left. Remove an older brief and try again.");
      return;
    }
    setBriefName("");
    toast.success(`“${name}” is in My Creations`);
  };
  const clearLab = () => {
    setPhotos([]);
    setPicks([]);
    setElements([]);
    setSummary(null);
    setDirection("");
    saveLink(null);
    setLinked(false);
  };

  const active = selecting ? photos.find((p) => p.id === selecting.photoId) : undefined;
  const field =
    "mt-2 w-full border border-input bg-card px-4 py-3 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-ring";

  return (
    <div className="pb-16">
      <PageIntro eyebrow="Inspiration Lab" title="Take the best of every cake you love">
        Add up to five photographs, tap or trace the details you want, then send your brief to the
        Design Studio.
      </PageIntro>

      <p className="mx-auto max-w-2xl border-y border-border px-6 py-4 text-center text-sm leading-relaxed text-muted-foreground">
        You choose every detail by hand. Photographs are not analysed by AI: only their colours are
        read, on your own device.
      </p>

      {/* I. Photographs */}
      <section className="mx-auto mt-12 max-w-6xl px-6">
        <StepHeading
          numeral="I"
          title="Your photographs"
          aside={`${photos.length} of ${MAX_PHOTOS}`}
        />
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={onFiles}
          aria-label="Add reference photos"
        />
        <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {photos.map((photo, i) => {
            const label = `Reference ${ROMAN[i]}`;
            const count = elements.filter((el) => el.photoId === photo.id).length;
            return (
              <li key={photo.id} className="min-w-0 border border-border bg-card">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => openSelector(photo.id)}
                    aria-label={`Open ${label.toLowerCase()} to select a detail`}
                    className="block w-full"
                  >
                    <img src={photo.src} alt={label} className="aspect-4/5 w-full object-cover" />
                  </button>
                  <p className="pointer-events-none absolute left-0 top-0 bg-primary px-3 py-2 font-display text-lg italic text-primary-foreground">
                    {label}
                  </p>
                  <button
                    type="button"
                    onClick={() => removePhoto(photo)}
                    aria-label={`Remove ${label.toLowerCase()}`}
                    className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full bg-background/90 text-primary"
                  >
                    <X aria-hidden strokeWidth={1.5} className="size-4" />
                  </button>
                </div>
                <div className="space-y-5 p-5">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <p className="text-sm text-muted-foreground">
                      {count === 0
                        ? "No details saved yet"
                        : `${count} ${count === 1 ? "detail" : "details"} saved`}
                    </p>
                    <button
                      type="button"
                      onClick={() => openSelector(photo.id)}
                      className={btn({ variant: "solid", className: "h-10 px-4" })}
                    >
                      Select a detail
                    </button>
                  </div>
                  {photo.palette.length > 0 && (
                    <div>
                      <p className="eyebrow mb-2.5 text-gold-deep">
                        Colours in this photo — tap to keep
                      </p>
                      <div className="flex gap-2.5">
                        {photo.palette.map((hex) => {
                          const order = picks.indexOf(hex);
                          return (
                            <button
                              key={hex}
                              type="button"
                              aria-pressed={order >= 0}
                              aria-label={`Colour ${hex}`}
                              onClick={() => togglePick(hex)}
                              className={`flex size-10 items-center justify-center rounded-full border border-foreground/15 outline-offset-2 ${
                                order >= 0 ? "outline-2 outline-gold-deep" : ""
                              }`}
                              style={{ background: hex }}
                            >
                              {order >= 0 && (
                                <span className="flex size-5 items-center justify-center rounded-full bg-background text-[0.65rem] font-medium text-primary">
                                  {order + 1}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          {photos.length < MAX_PHOTOS && (
            <li>
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInput.current?.click()}
                className="niche flex aspect-4/5 w-full flex-col items-center justify-center gap-4 border border-dashed border-primary/40 px-8 text-center transition-colors hover:border-primary disabled:opacity-60"
              >
                <ImagePlus aria-hidden strokeWidth={1} className="size-9 text-gold-deep" />
                <span className="font-display text-2xl text-primary">
                  {busy
                    ? "Preparing your photos…"
                    : photos.length
                      ? "Add another photo"
                      : "Add reference photos"}
                </span>
                <span className="text-sm text-muted-foreground">
                  {photos.length
                    ? `${MAX_PHOTOS - photos.length} more, if you wish`
                    : `Up to ${MAX_PHOTOS} photographs from your device`}
                </span>
              </button>
            </li>
          )}
        </ul>
      </section>

      {photos.length > 0 && (
        <>
          {/* II. Element Library */}
          <section className="mx-auto mt-14 max-w-3xl px-6">
            <StepHeading
              numeral="II"
              title="Element Library"
              aside={`${elements.length} ${elements.length === 1 ? "detail" : "details"}`}
            />
            {elements.length === 0 && picks.length === 0 ? (
              <p className="text-muted-foreground">
                Your library is empty. Open a photograph above, tap or trace a detail you love, and
                it will be kept here.
              </p>
            ) : (
              <div className="space-y-8">
                {ELEMENT_CATEGORIES.map((cat) => {
                  const list = elements.filter((el) => el.category === cat.id);
                  if (!list.length) return null;
                  return (
                    <div key={cat.id}>
                      <h3 className="eyebrow mb-1 text-gold-deep">{cat.label}</h3>
                      <ul className="divide-y divide-border">
                        {list.map((el, i) => (
                          <li
                            key={el.id}
                            className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-4"
                          >
                            <div className="niche flex size-20 items-center justify-center border border-border p-1.5">
                              <img
                                src={el.src}
                                alt={`${cat.label} detail from ${refOf(el.photoId)}`}
                                className="max-h-full max-w-full object-contain"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="font-display text-xl text-primary">
                                From {refOf(el.photoId)}
                              </p>
                              <label className="block">
                                <span className="sr-only">Note about this detail</span>
                                <input
                                  value={el.note}
                                  maxLength={120}
                                  onChange={(e) => patchElement(el.id, { note: e.target.value })}
                                  placeholder="What do you love about it?"
                                  className="mt-1 h-10 w-full border-b border-input bg-transparent text-base text-foreground placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:outline-0"
                                />
                              </label>
                              <div className="mt-2 flex flex-wrap items-center gap-x-4">
                                <button
                                  type="button"
                                  onClick={() => openSelector(el.photoId, el)}
                                  className={btn({ variant: "quiet", className: "px-0" })}
                                >
                                  Replace
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setElements((l) => l.filter((x) => x.id !== el.id))
                                  }
                                  className={btn({ variant: "quiet", className: "px-0" })}
                                >
                                  Remove
                                </button>
                                <span className="grow" />
                                <button
                                  type="button"
                                  aria-label="Move earlier"
                                  disabled={i === 0}
                                  onClick={() => setElements((l) => moveElement(l, el.id, -1))}
                                  className="flex size-10 items-center justify-center text-primary disabled:opacity-25"
                                >
                                  <ArrowUp aria-hidden strokeWidth={1.25} className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Move later"
                                  disabled={i === list.length - 1}
                                  onClick={() => setElements((l) => moveElement(l, el.id, 1))}
                                  className="flex size-10 items-center justify-center text-primary disabled:opacity-25"
                                >
                                  <ArrowDown aria-hidden strokeWidth={1.25} className="size-4" />
                                </button>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                {picks.length > 0 && (
                  <div>
                    <h3 className="eyebrow mb-3 text-gold-deep">Colours</h3>
                    <ul className="flex flex-wrap gap-x-5 gap-y-3">
                      {picks.map((hex, i) => (
                        <li key={hex} className="flex items-center gap-2.5">
                          <button
                            type="button"
                            aria-label={`Remove colour ${hex}`}
                            onClick={() => togglePick(hex)}
                            className="size-10 rounded-full border border-foreground/15"
                            style={{ background: hex }}
                          />
                          <span className="text-sm text-muted-foreground">
                            {PICK_ROLES[i] ?? "Accent"}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-3 text-sm text-muted-foreground">
                      The first three set the frosting, piping and flower shades in the Design
                      Studio. Tap a colour to remove it.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* III. Brief */}
          <section className="mx-auto mt-14 max-w-3xl px-6">
            <StepHeading numeral="III" title="Your design brief" />
            <fieldset>
              <legend className="eyebrow mb-3 text-gold-deep">Tiers</legend>
              <div className="flex gap-2">
                {Array.from({ length: MAX_TIERS }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={tiers === n}
                    aria-label={`${n} ${n === 1 ? "tier" : "tiers"}`}
                    onClick={() => setTiers(n)}
                    className={`size-11 border font-display text-xl ${
                      tiers === n
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-primary"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="mt-7 block">
              <span className="eyebrow text-gold-deep">Summary of your selections</span>
              <textarea
                value={summary ?? written}
                rows={7}
                maxLength={1200}
                onChange={(e) => setSummary(e.target.value)}
                className={field}
              />
            </label>
            <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {summary === null
                  ? "Written from your selections. Edit it freely."
                  : "You have edited this summary; it no longer follows your selections."}
              </p>
              {summary !== null && (
                <button
                  type="button"
                  onClick={() => setSummary(null)}
                  className={btn({ variant: "quiet", className: "px-0" })}
                >
                  Rewrite
                </button>
              )}
            </div>

            <label className="mt-7 block">
              <span className="eyebrow text-gold-deep">Your creative direction</span>
              <textarea
                value={direction}
                rows={4}
                maxLength={800}
                onChange={(e) => setDirection(e.target.value)}
                placeholder="Describe the cake you imagine: the occasion, the mood, what matters most."
                className={field}
              />
            </label>

            <button
              type="button"
              onClick={sendToStudio}
              className={btn({ variant: "gold", className: "mt-8 w-full" })}
            >
              {linked ? "Update my cake in the Design Studio" : "Send to Design Studio"}
            </button>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Your photographs, saved details, colours and words travel with you, and stay here so
              you can come back and change them.
            </p>

            <div className="mt-8 border border-dashed border-primary/40 p-5">
              <button
                type="button"
                disabled
                className={btn({ variant: "outline", className: "w-full" })}
              >
                Generate my cake
              </button>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                <span className="text-primary">Awaiting approval.</span> A photographic image of
                your concept needs a paid AI image service, which has not been connected. Nothing
                here is generated by AI.
              </p>
            </div>
          </section>

          {/* IV. Baker's Notes */}
          <section className="mx-auto mt-14 max-w-3xl px-6">
            <StepHeading numeral="IV" title="Baker’s Notes" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              General guidance chosen from the kinds of detail in your library. It is not written by
              AI and does not confirm that your design can be made: only your baker can do that.
            </p>
            <dl className="mt-5 space-y-5">
              {elementNotes([...new Set(elements.map((el) => el.category))], tiers).map((n) => (
                <div key={n.title} className="border-l border-gold pl-4">
                  <dt className="eyebrow text-gold-deep">{n.title}</dt>
                  <dd className="mt-1 leading-relaxed text-foreground">{n.text}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mx-auto mt-14 max-w-3xl px-6">
            <div className="border-t border-gold pt-8">
              <h2 className="text-2xl text-primary">Keep this inspiration brief</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label>
                  <span className="sr-only">Brief name</span>
                  <input
                    value={briefName}
                    maxLength={60}
                    onChange={(e) => setBriefName(e.target.value)}
                    placeholder="Name this brief"
                    className="h-12 w-full border border-input bg-card px-4 font-display text-xl text-primary placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-ring"
                  />
                </label>
                <button type="button" onClick={saveBrief} className={btn({ variant: "solid" })}>
                  Save brief
                </button>
              </div>
              <button
                type="button"
                onClick={clearLab}
                className={btn({ variant: "quiet", className: "mt-2 w-full" })}
              >
                Clear the Lab
              </button>
            </div>
          </section>
        </>
      )}

      {selecting && active && (
        <DetailSelector
          src={active.src}
          label={refOf(active.id)}
          {...(selecting.replace ? { category: selecting.replace.category } : {})}
          onSave={saveDetail}
          onClose={() => setSelecting(null)}
        />
      )}
    </div>
  );
}

function StepHeading({
  numeral,
  title,
  aside,
}: {
  numeral: string;
  title: string;
  aside?: string;
}) {
  return (
    <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-b border-gold pb-3">
      <h2 className="text-3xl text-primary">
        <span className="mr-3 italic text-gold-deep">{numeral}</span>
        {title}
      </h2>
      {aside ? (
        <p className="eyebrow pb-1.5 text-muted-foreground" aria-live="polite">
          {aside}
        </p>
      ) : null}
    </div>
  );
}

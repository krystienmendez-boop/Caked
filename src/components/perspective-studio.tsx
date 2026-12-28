import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from "react";
import { TransformComponent, TransformWrapper, useControls } from "react-zoom-pan-pinch";

import { btn } from "@/components/atelier";
import { CakePreview } from "@/components/cake-preview";
import { ROMAN, type CakeDesign } from "@/lib/cake";
import type { Cake3DHandle } from "@/components/cake-3d";
import type { BoardPhoto } from "@/lib/storage";

const Cake3D = lazy(() => import("@/components/cake-3d"));

type Mode = "digital" | "photo";

const MODES: { id: Mode; label: string }[] = [
  { id: "digital", label: "Digital Cake Design" },
  { id: "photo", label: "Real Cake Photography" },
];

function ZoomButtons() {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  const cls =
    "flex size-11 items-center justify-center border border-primary/30 bg-background/90 text-primary backdrop-blur-sm hover:border-primary";
  return (
    <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
      <button type="button" aria-label="Zoom in" className={cls} onClick={() => zoomIn(0.6)}>
        <Plus aria-hidden strokeWidth={1.25} className="size-5" />
      </button>
      <button type="button" aria-label="Zoom out" className={cls} onClick={() => zoomOut(0.6)}>
        <Minus aria-hidden strokeWidth={1.25} className="size-5" />
      </button>
      <button
        type="button"
        aria-label="Reset view"
        className={cls}
        onClick={() => resetTransform()}
      >
        <RotateCcw aria-hidden strokeWidth={1.25} className="size-4" />
      </button>
    </div>
  );
}

/** Pinch, scroll-wheel and button zoom with drag to move. */
function Inspector({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1);
  return (
    <div className="niche relative size-full touch-none overflow-hidden">
      <TransformWrapper
        minScale={1}
        maxScale={6}
        centerOnInit
        doubleClick={{ mode: "reset" }}
        onTransform={(_ref, state) => setScale(state.scale)}
      >
        <ZoomButtons />
        <p
          className="eyebrow absolute left-4 top-4 z-10 bg-background/85 px-2 py-1 text-primary"
          aria-live="polite"
        >
          {Math.round(scale * 100)}%
        </p>
        <TransformComponent
          wrapperStyle={{ width: "100%", height: "100%" }}
          contentStyle={{ width: "100%", height: "100%" }}
        >
          {children}
        </TransformComponent>
      </TransformWrapper>
    </div>
  );
}

const VIEW_BTN =
  "flex h-11 items-center justify-center border border-primary/30 bg-background/90 text-primary backdrop-blur-sm hover:border-primary";

/** The 3D cake with its controls. Falls back to the flat drawing where 3D graphics are unavailable. */
function Digital({ design }: { design: CakeDesign }) {
  const cake = useRef<Cake3DHandle>(null);
  const angleLabel = useRef<HTMLParagraphElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const probe = document.createElement("canvas");
    setSupported(!!(probe.getContext("webgl2") ?? probe.getContext("webgl")));
  }, []);
  const onAngle = (degrees: number) => {
    const el = angleLabel.current;
    if (!el) return;
    el.textContent =
      degrees === 0 ? "Front" : `${Math.abs(degrees)}° ${degrees < 0 ? "left" : "right"}`;
  };
  if (supported === null) return <div className="niche size-full" />;
  if (!supported) {
    return (
      <div className="relative size-full">
        <Inspector>
          <CakePreview design={design} className="size-full" />
        </Inspector>
        <p className="absolute inset-x-4 bottom-4 bg-background/90 p-3 text-center text-sm text-muted-foreground">
          This device cannot show 3D graphics, so the flat drawing is shown instead.
        </p>
      </div>
    );
  }
  return (
    <div className="niche relative size-full overflow-hidden">
      <Suspense fallback={null}>
        <Cake3D ref={cake} design={design} onAngle={onAngle} onReady={() => setReady(true)} />
      </Suspense>
      {!ready && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
          Preparing the cake…
        </p>
      )}
      <p
        ref={angleLabel}
        className="eyebrow absolute left-4 top-4 bg-background/85 px-2 py-1 text-primary"
        aria-live="polite"
      >
        Front
      </p>
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        <button
          type="button"
          aria-label="Zoom in"
          className={`${VIEW_BTN} w-11`}
          onClick={() => cake.current?.zoom(0.75)}
        >
          <Plus aria-hidden strokeWidth={1.25} className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          className={`${VIEW_BTN} w-11`}
          onClick={() => cake.current?.zoom(1.33)}
        >
          <Minus aria-hidden strokeWidth={1.25} className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Reset view"
          className={`${VIEW_BTN} w-11`}
          onClick={() => cake.current?.reset()}
        >
          <RotateCcw aria-hidden strokeWidth={1.25} className="size-4" />
        </button>
      </div>
      <div className="absolute bottom-4 left-4 flex gap-2">
        {(
          [
            ["Left", -90],
            ["Front", 0],
            ["Right", 90],
          ] as const
        ).map(([label, degrees]) => (
          <button
            key={label}
            type="button"
            className={`${VIEW_BTN} eyebrow px-3`}
            onClick={() => cake.current?.turn(degrees)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function PerspectiveStudio({
  design,
  name,
  photos,
  onClose,
}: {
  design: CakeDesign;
  name: string;
  /** The visitor's own inspiration photographs for this design. */
  photos: BoardPhoto[];
  onClose: () => void;
}) {
  const [mode, setMode] = useState<Mode>("digital");
  const [photoId, setPhotoId] = useState<string | null>(photos[0]?.id ?? null);
  const photo = photos.find((p) => p.id === photoId);

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-background"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
            <div className="min-w-0">
              <p className="eyebrow text-gold-deep">Perspective Studio</p>
              <DialogPrimitive.Title className="truncate font-display text-2xl italic text-primary">
                {name}
              </DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close
              aria-label="Close Perspective Studio"
              className="flex size-11 shrink-0 items-center justify-center text-primary"
            >
              <X aria-hidden strokeWidth={1.25} className="size-6" />
            </DialogPrimitive.Close>
          </div>

          <div
            role="tablist"
            aria-label="Viewing mode"
            className="grid grid-cols-2 border-b border-border"
          >
            {MODES.map((m) => (
              <button
                key={m.id}
                role="tab"
                type="button"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={`border-b-2 px-2 py-3 text-[0.62rem] uppercase tracking-[0.16em] transition-colors ${
                  mode === m.id
                    ? "border-gold text-primary"
                    : "border-transparent text-muted-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1">
            {mode === "digital" ? (
              <Digital design={design} />
            ) : photo ? (
              <Inspector key={photo.id}>
                <img
                  src={photo.src}
                  alt={`Your reference photograph ${ROMAN[photos.indexOf(photo)] ?? ""}`}
                  draggable={false}
                  className="size-full object-contain"
                />
              </Inspector>
            ) : (
              <div className="niche flex size-full flex-col items-center justify-center px-8 text-center">
                <h3 className="text-3xl text-primary">No photographs yet</h3>
                <p className="mt-3 max-w-sm leading-relaxed text-muted-foreground">
                  This view shows the real photographs you add in the Inspiration Lab, beside your
                  design. No photograph of your own cake exists until a baker makes it.
                </p>
                <Link to="/lab" className={btn({ variant: "solid", className: "mt-7" })}>
                  Open the Inspiration Lab
                </Link>
              </div>
            )}
          </div>

          {mode === "photo" && photos.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-border px-5 py-3">
              {photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`Show reference ${ROMAN[i]}`}
                  aria-pressed={p.id === photoId}
                  onClick={() => setPhotoId(p.id)}
                  className={`size-14 shrink-0 border-2 ${p.id === photoId ? "border-gold" : "border-transparent"}`}
                >
                  <img src={p.src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <dl className="space-y-2 border-t border-border px-5 py-4 text-sm leading-snug">
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
              <dt className="eyebrow pt-0.5 text-primary">Works today</dt>
              <dd className="text-muted-foreground">
                {mode === "digital"
                  ? "A 3D model of your design. Drag with a finger to turn it through 180°, pinch or use the buttons to zoom."
                  : "Your own real reference photographs. Pinch to zoom, drag to move."}
              </dd>
            </div>
            <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
              <dt className="eyebrow pt-0.5 text-gold-deep">Awaiting</dt>
              <dd className="text-muted-foreground">
                {mode === "digital"
                  ? "The model is a digital sketch of your choices, not a photograph, and it does not show details saved from your photographs."
                  : "A photographic image of your own design. That needs a paid AI image service, which is not connected."}
              </dd>
            </div>
          </dl>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

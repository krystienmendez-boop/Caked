import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Eraser, Hand, PenLine, Undo2, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { toast } from "sonner";

import { btn } from "@/components/atelier";
import {
  ELEMENT_CATEGORIES,
  cutOut,
  growRegion,
  loadImage,
  maskBounds,
  type ElementCategoryId,
} from "@/lib/lab";

type Tool = "tap" | "trace";
interface Work {
  img: HTMLImageElement;
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

const VEIL = [38, 10, 18, 150] as const;
const EDGE = [214, 178, 104, 255] as const;

/** Full-screen view of one photograph where a detail is tapped or traced, isolated and saved. */
export function DetailSelector({
  src,
  label,
  category: initialCategory,
  onSave,
  onClose,
}: {
  src: string;
  label: string;
  /** Preselected when an existing element is being replaced. */
  category?: ElementCategoryId;
  onSave: (category: ElementCategoryId, cutout: string) => void;
  onClose: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const work = useRef<Work | null>(null);
  const mask = useRef<Uint8Array>(new Uint8Array(0));
  const history = useRef<Uint8Array[]>([]);
  const lastTap = useRef<{ x: number; y: number; base: Uint8Array } | null>(null);
  const path = useRef<{ x: number; y: number }[]>([]);
  const drawing = useRef(false);

  const [tool, setTool] = useState<Tool>("tap");
  const [reach, setReach] = useState(36);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [selected, setSelected] = useState(false);
  const [cutout, setCutout] = useState<string | null>(null);
  const [category, setCategory] = useState<ElementCategoryId | null>(initialCategory ?? null);

  const paint = useCallback(() => {
    const canvas = overlay.current;
    const wk = work.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !wk || !ctx) return;
    const m = mask.current;
    const any = m.includes(1);
    const pixels = ctx.createImageData(wk.w, wk.h);
    if (any) {
      for (let p = 0; p < m.length; p += 1) {
        let c: readonly number[] | null = VEIL;
        if (m[p]) {
          const x = p % wk.w;
          const edge =
            x === 0 || x === wk.w - 1 || !m[p - 1] || !m[p + 1] || !m[p - wk.w] || !m[p + wk.w];
          c = edge ? EDGE : null;
        }
        if (c) pixels.data.set(c, p * 4);
      }
    }
    ctx.putImageData(pixels, 0, 0);
    const pts = path.current;
    const first = pts[0];
    if (first && pts.length > 1) {
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgb(214 178 104)";
      ctx.stroke();
    }
    setSelected(any);
  }, []);

  // Read the photograph's pixels once, at a size that keeps tap selection instant on a phone.
  useEffect(() => {
    let live = true;
    void loadImage(src).then((img) => {
      if (!live) return;
      const scale = Math.min(1, 440 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      work.current = { img, data: ctx.getImageData(0, 0, w, h).data, w, h };
      mask.current = new Uint8Array(w * h);
      const fit = () => {
        const el = stage.current;
        if (!el) return;
        const k = Math.min(el.clientWidth / w, el.clientHeight / h);
        setBox({ w: Math.floor(w * k), h: Math.floor(h * k) });
      };
      fit();
      const observer = new ResizeObserver(fit);
      if (stage.current) observer.observe(stage.current);
      cleanup = () => observer.disconnect();
    });
    let cleanup = () => {};
    return () => {
      live = false;
      cleanup();
    };
  }, [src]);

  const remember = () => {
    history.current = [...history.current.slice(-11), mask.current.slice()];
  };
  const point = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const wk = work.current;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!wk) return { x: 0, y: 0 };
    return {
      x: ((e.clientX - rect.left) / rect.width) * wk.w,
      y: ((e.clientY - rect.top) / rect.height) * wk.h,
    };
  };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const wk = work.current;
    if (!wk) return;
    const pt = point(e);
    if (tool === "tap") {
      remember();
      lastTap.current = { ...pt, base: mask.current.slice() };
      growRegion(wk.data, wk.w, wk.h, pt.x, pt.y, reach, mask.current);
      paint();
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    path.current = [pt];
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    path.current.push(point(e));
    paint();
  };
  const onUp = () => {
    const wk = work.current;
    if (!drawing.current || !wk) return;
    drawing.current = false;
    const pts = path.current;
    path.current = [];
    const first = pts[0];
    if (first && pts.length > 5) {
      const canvas = document.createElement("canvas");
      canvas.width = wk.w;
      canvas.height = wk.h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.beginPath();
        ctx.moveTo(first.x, first.y);
        for (const pt of pts) ctx.lineTo(pt.x, pt.y);
        ctx.closePath();
        ctx.fill();
        const filled = ctx.getImageData(0, 0, wk.w, wk.h).data;
        remember();
        lastTap.current = null;
        for (let p = 0; p < mask.current.length; p += 1)
          if ((filled[p * 4 + 3] ?? 0) > 127) mask.current[p] = 1;
      }
    }
    paint();
  };

  const changeReach = (value: number) => {
    setReach(value);
    const wk = work.current;
    const tap = lastTap.current;
    if (!wk || !tap) return;
    mask.current = growRegion(wk.data, wk.w, wk.h, tap.x, tap.y, value, tap.base.slice());
    paint();
  };
  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    mask.current = prev;
    lastTap.current = null;
    paint();
  };
  const clear = () => {
    remember();
    mask.current = new Uint8Array(mask.current.length);
    lastTap.current = null;
    paint();
  };
  const isolate = () => {
    const wk = work.current;
    if (!wk) return;
    const bounds = maskBounds(mask.current, wk.w, wk.h);
    if (!bounds || bounds.w < 6 || bounds.h < 6) {
      toast.message("Select a little more of the detail first.");
      return;
    }
    setCutout(cutOut(wk.img, mask.current, wk.w, wk.h));
  };

  const toolBtn = (id: Tool, text: string, Icon: typeof Hand) => (
    <button
      type="button"
      aria-pressed={tool === id}
      onClick={() => setTool(id)}
      className={`flex h-10 items-center gap-2 border px-3 text-[0.62rem] uppercase tracking-[0.16em] ${
        tool === id
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-muted-foreground"
      }`}
    >
      <Icon aria-hidden strokeWidth={1.25} className="size-4" />
      {text}
    </button>
  );
  const iconBtn =
    "flex size-10 items-center justify-center border border-border text-primary disabled:opacity-40";

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-background"
        >
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
            <div className="min-w-0">
              <p className="eyebrow text-gold-deep">
                {cutout ? "Isolated detail" : "Select a detail"}
              </p>
              <DialogPrimitive.Title className="truncate font-display text-2xl italic text-primary">
                {label}
              </DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="flex size-11 shrink-0 items-center justify-center text-primary"
            >
              <X aria-hidden strokeWidth={1.25} className="size-6" />
            </DialogPrimitive.Close>
          </div>

          {cutout ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
              <div className="niche flex min-h-56 flex-1 items-center justify-center p-8">
                <img
                  src={cutout}
                  alt="The detail you selected, cut out of the photograph"
                  className="max-h-full max-w-full object-contain drop-shadow-lg"
                />
              </div>
              <fieldset className="border-t border-border px-5 py-4">
                <legend className="eyebrow float-left mb-3 w-full text-gold-deep">
                  File it under
                </legend>
                <div className="flex flex-wrap gap-2">
                  {ELEMENT_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={category === c.id}
                      onClick={() => setCategory(c.id)}
                      className={`h-9 border px-3 text-xs tracking-wide ${
                        category === c.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCutout(null)}
                    className={btn({ variant: "outline", className: "px-3" })}
                  >
                    Adjust
                  </button>
                  <button
                    type="button"
                    disabled={!category}
                    onClick={() => category && onSave(category, cutout)}
                    className={btn({ variant: "gold", className: "px-3" })}
                  >
                    Save detail
                  </button>
                </div>
              </fieldset>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2 border-b border-border px-5 py-3">
                {toolBtn("tap", "Tap", Hand)}
                {toolBtn("trace", "Trace", PenLine)}
                <span className="grow" />
                <button
                  type="button"
                  aria-label="Undo"
                  onClick={undo}
                  disabled={!selected}
                  className={iconBtn}
                >
                  <Undo2 aria-hidden strokeWidth={1.25} className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label="Clear selection"
                  onClick={clear}
                  disabled={!selected}
                  className={iconBtn}
                >
                  <Eraser aria-hidden strokeWidth={1.25} className="size-4" />
                </button>
              </div>
              <div
                ref={stage}
                className="niche flex min-h-0 flex-1 items-center justify-center overflow-hidden p-3"
              >
                {box && (
                  <div className="relative shrink-0" style={{ width: box.w, height: box.h }}>
                    <img
                      src={src}
                      alt={label}
                      draggable={false}
                      className="size-full select-none"
                    />
                    <canvas
                      ref={overlay}
                      width={work.current?.w ?? 1}
                      height={work.current?.h ?? 1}
                      aria-label={
                        tool === "tap"
                          ? "Tap a detail in the photograph to select it"
                          : "Trace around a detail in the photograph"
                      }
                      onPointerDown={onDown}
                      onPointerMove={onMove}
                      onPointerUp={onUp}
                      onPointerCancel={onUp}
                      className="absolute inset-0 size-full cursor-crosshair touch-none"
                    />
                  </div>
                )}
              </div>
              <div className="border-t border-border px-5 py-4">
                {tool === "tap" ? (
                  <label className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4">
                    <span className="eyebrow text-gold-deep">Reach</span>
                    <input
                      type="range"
                      min={8}
                      max={110}
                      value={reach}
                      onChange={(e) => changeReach(Number(e.target.value))}
                      className="h-8 w-full accent-(--primary)"
                    />
                  </label>
                ) : null}
                <p className="mt-1 text-sm leading-snug text-muted-foreground">
                  {tool === "tap"
                    ? "Tap a decoration to select it. Tap again to add more, and slide Reach if too much or too little is caught."
                    : "Draw a loop around the detail with your finger. Each loop adds to the selection."}
                </p>
                <button
                  type="button"
                  disabled={!selected}
                  onClick={isolate}
                  className={btn({ variant: "solid", className: "mt-4 w-full" })}
                >
                  Isolate this detail
                </button>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

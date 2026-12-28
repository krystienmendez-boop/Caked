import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageIntro, btn } from "@/components/atelier";
import { CakePreview } from "@/components/cake-preview";
import { briefText, describeDesign } from "@/lib/cake";
import {
  loadBoards,
  loadCreations,
  newId,
  saveBoards,
  saveCreations,
  saveLabDraft,
  saveLink,
  type Board,
  type Creation,
} from "@/lib/storage";

export const Route = createFileRoute("/creations")({
  head: () => ({
    meta: [
      { title: "My Creations — Caked" },
      {
        name: "description",
        content: "Your saved cake designs and inspiration briefs, kept privately on your device.",
      },
      { property: "og:title", content: "My Creations — Caked" },
      { property: "og:description", content: "Your saved cake designs and inspiration briefs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Creations,
});

const formatDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

function Creations() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"designs" | "boards">("designs");
  const [creations, setCreations] = useState<Creation[]>([]);
  const [boards, setBoards] = useState<Board[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCreations(loadCreations());
    setBoards(loadBoards());
    setReady(true);
  }, []);

  const putCreations = (list: Creation[]) => {
    if (saveCreations(list)) setCreations(list);
    else toast.error("Your device has no room left to save this.");
  };
  const putBoards = (list: Board[]) => {
    if (saveBoards(list)) setBoards(list);
  };

  const duplicate = (c: Creation) => {
    const now = Date.now();
    putCreations([
      { ...c, id: newId(), name: `${c.name} — copy`, createdAt: now, updatedAt: now },
      ...creations,
    ]);
  };
  const removeCreation = (c: Creation) => {
    const before = creations;
    putCreations(creations.filter((x) => x.id !== c.id));
    toast(`“${c.name}” removed`, {
      action: { label: "Undo", onClick: () => putCreations(before) },
    });
  };
  const copyBrief = async (c: Creation) => {
    try {
      await navigator.clipboard.writeText(briefText(c.name, c.design));
      toast.success("Design brief copied — paste it anywhere.");
    } catch {
      toast.error("Copying is not available in this browser.");
    }
  };
  const removeBoard = (b: Board) => {
    const before = boards;
    putBoards(boards.filter((x) => x.id !== b.id));
    toast(`“${b.name}” removed`, { action: { label: "Undo", onClick: () => putBoards(before) } });
  };
  const openBoard = (b: Board) => {
    const { photos, picks, elements, summary, direction, tiers } = b;
    if (!saveLabDraft({ photos, picks, elements, summary, direction, tiers })) {
      toast.error("Your device has no room left to open this brief.");
      return;
    }
    // A brief opened from here starts a fresh design rather than changing one already in the Studio.
    saveLink(null);
    void navigate({ to: "/lab" });
  };

  return (
    <div className="pb-16">
      <PageIntro eyebrow="My Creations" title="Your private collection">
        Designs and inspiration briefs are kept on this device, for your eyes only.
      </PageIntro>

      <div
        role="tablist"
        aria-label="Collection"
        className="mx-auto flex max-w-6xl justify-center gap-10 border-b border-border px-6"
      >
        {(
          [
            ["designs", "Designs", creations.length],
            ["boards", "Inspiration briefs", boards.length],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`eyebrow border-b-2 py-4 transition-colors ${
              tab === id
                ? "border-gold text-primary"
                : "border-transparent text-muted-foreground hover:text-primary"
            }`}
          >
            {label} <span className="text-gold-deep">({count})</span>
          </button>
        ))}
      </div>

      <div className="mx-auto max-w-6xl px-6 pt-10">
        {!ready ? null : tab === "designs" ? (
          creations.length === 0 ? (
            <Empty
              title="No designs yet"
              text="Compose your first cake in the Design Studio and it will be waiting for you here."
              to="/studio"
              cta="Enter the Design Studio"
            />
          ) : (
            <ul className="grid grid-cols-1 gap-10 md:grid-cols-2 xl:grid-cols-3">
              {creations.map((c) => (
                <li key={c.id} className="min-w-0 border border-border bg-card">
                  <Link
                    to="/studio"
                    search={{ id: c.id }}
                    className="niche block"
                    aria-label={`Refine ${c.name} in the Design Studio`}
                  >
                    <CakePreview design={c.design} className="mx-auto h-72 w-full" />
                  </Link>
                  <div className="p-5">
                    <p className="eyebrow text-gold-deep">{formatDate(c.updatedAt)}</p>
                    <h2 className="mt-2 truncate text-3xl italic text-primary">{c.name}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {describeDesign(c.design)
                        .slice(0, 4)
                        .map((r) => r.value)
                        .join(" · ")}
                    </p>
                    {c.brief && c.brief.photos.length > 0 && (
                      <div className="mt-4 flex items-center gap-2">
                        {c.brief.photos.map((p) => (
                          <img
                            key={p.id}
                            src={p.src}
                            alt=""
                            loading="lazy"
                            className="size-9 object-cover"
                          />
                        ))}
                        <p className="eyebrow ml-1 text-muted-foreground">With its inspiration</p>
                      </div>
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <Link
                        to="/studio"
                        search={{ id: c.id }}
                        className={btn({ variant: "solid", className: "px-3" })}
                      >
                        Refine
                      </Link>
                      <button
                        type="button"
                        onClick={() => copyBrief(c)}
                        className={btn({ variant: "outline", className: "px-3" })}
                      >
                        Copy brief
                      </button>
                    </div>
                    <div className="mt-1 flex justify-between">
                      <button
                        type="button"
                        onClick={() => duplicate(c)}
                        className={btn({ variant: "quiet", className: "px-0" })}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCreation(c)}
                        className={btn({ variant: "quiet", className: "px-0" })}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : boards.length === 0 ? (
          <Empty
            title="No inspiration briefs yet"
            text="Bring your photographs to the Inspiration Lab, select the details you love and save your brief."
            to="/lab"
            cta="Open the Inspiration Lab"
          />
        ) : (
          <ul className="grid grid-cols-1 gap-10 md:grid-cols-2 xl:grid-cols-3">
            {boards.map((b) => {
              return (
                <li key={b.id} className="min-w-0 border border-border bg-card">
                  <div className="grid aspect-4/3 grid-flow-col auto-cols-fr gap-0.5 overflow-hidden bg-border">
                    {b.photos.slice(0, 3).map((p) => (
                      <img
                        key={p.id}
                        src={p.src}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ))}
                  </div>
                  <div className="p-5">
                    <p className="eyebrow text-gold-deep">
                      {formatDate(b.createdAt)} · {b.photos.length}{" "}
                      {b.photos.length === 1 ? "photo" : "photos"}
                    </p>
                    <h2 className="mt-2 truncate text-3xl italic text-primary">{b.name}</h2>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {b.direction.trim() ||
                        b.summary?.trim() ||
                        `${b.elements.length} saved ${b.elements.length === 1 ? "detail" : "details"}`}
                    </p>
                    {b.elements.length > 0 && (
                      <ul className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
                        {b.elements.map((el) => (
                          <li
                            key={el.id}
                            className="niche flex size-14 shrink-0 items-center justify-center border border-border p-1"
                          >
                            <img
                              src={el.src}
                              alt=""
                              className="max-h-full max-w-full object-contain"
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                    {b.picks.length > 0 && (
                      <div className="mt-4 flex gap-2">
                        {b.picks.map((hex) => (
                          <span
                            key={hex}
                            className="size-7 rounded-full border border-foreground/15"
                            style={{ background: hex }}
                          />
                        ))}
                      </div>
                    )}
                    <div className="mt-5 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openBoard(b)}
                        className={btn({ variant: "solid", className: "px-3" })}
                      >
                        Open in Lab
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBoard(b)}
                        className={btn({ variant: "outline", className: "px-3" })}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Empty({
  title,
  text,
  to,
  cta,
}: {
  title: string;
  text: string;
  to: "/studio" | "/lab";
  cta: string;
}) {
  return (
    <div className="niche mx-auto max-w-xl border border-border px-6 py-14 text-center">
      <p className="font-display text-5xl italic text-gold-deep">∅</p>
      <h2 className="mt-3 text-3xl text-primary">{title}</h2>
      <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted-foreground">{text}</p>
      <Link to={to} className={btn({ variant: "solid", className: "mt-8" })}>
        {cta}
      </Link>
    </div>
  );
}

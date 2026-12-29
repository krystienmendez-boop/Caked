import { useQuery } from "@tanstack/react-query";
import { ClientOnly, createFileRoute, Link } from "@tanstack/react-router";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { Suspense, lazy, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import type { MapCenter } from "@/components/bakery-map";

import { PageIntro, btn } from "@/components/atelier";

// The map library needs the browser, so it loads after the page does.
const BakeryMap = lazy(() => import("@/components/bakery-map"));

/** Looks a place name up on OpenStreetMap. Returns null when nothing matches. */
async function findPlace(q: string): Promise<(MapCenter & { name: string }) | null> {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`,
  );
  if (!res.ok) throw new Error("place search unavailable");
  const first = ((await res.json()) as { lat: string; lon: string; display_name: string }[])[0];
  if (!first) return null;
  return {
    lat: Number(first.lat),
    lon: Number(first.lon),
    name: first.display_name.split(",").slice(0, 2).join(","),
  };
}

export const Route = createFileRoute("/bakery")({
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q.trim() ? { q: q.trim().slice(0, 80) } : {};
  },
  head: () => ({
    meta: [
      { title: "Find a Bakery — Caked" },
      {
        name: "description",
        content: "Search for a bakery near you to bring your Caked design to life.",
      },
      { property: "og:title", content: "Find a Bakery — Caked" },
      {
        property: "og:description",
        content: "Search for a bakery near you to bring your cake design to life.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Bakery,
});

function Bakery() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [text, setText] = useState(q ?? "");
  useEffect(() => setText(q ?? ""), [q]);
  const [here, setHere] = useState<MapCenter | null>(null);
  const place = useQuery({
    queryKey: ["place", q],
    queryFn: () => findPlace(q ?? ""),
    enabled: Boolean(q),
    staleTime: Infinity,
    retry: false,
  });
  const center: MapCenter | null = q ? (place.data ?? null) : here;

  const locate = () => {
    if (!("geolocation" in navigator)) {
      toast.error("Your browser cannot share your location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setHere({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        void navigate({ to: ".", search: {} });
      },
      () => toast.error("We could not read your location. Search by city instead."),
    );
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    void navigate({ to: ".", search: value ? { q: value } : {} });
  };

  return (
    <div className="pb-16">
      <PageIntro eyebrow="Find a Bakery" title="From design to pâtisserie">
        Search by city, town or postcode to find a bakery that can bring your composition to life.
      </PageIntro>

      <form
        onSubmit={submit}
        role="search"
        className="mx-auto flex max-w-xl flex-col gap-3 px-6 sm:flex-row"
      >
        <label className="relative flex-1">
          <span className="sr-only">City, town or postcode</span>
          <Search
            aria-hidden
            strokeWidth={1.25}
            className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gold-deep"
          />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="City, town or postcode"
            maxLength={80}
            className="h-12 w-full border border-input bg-card pl-11 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
          />
        </label>
        <button type="submit" className={btn({ variant: "solid" })}>
          Search
        </button>
      </form>

      <div className="mx-auto mt-3 max-w-xl px-6">
        <button
          type="button"
          onClick={locate}
          className={btn({ variant: "quiet", className: "px-0" })}
        >
          <LocateFixed aria-hidden strokeWidth={1.25} className="size-4" />
          Use my location
        </button>
      </div>

      <div className="relative isolate mx-auto mt-4 h-80 max-w-4xl border-y border-border bg-secondary sm:h-[26rem] lg:border-x">
        <ClientOnly fallback={null}>
          <Suspense fallback={null}>
            <BakeryMap center={center} />
          </Suspense>
        </ClientOnly>
      </div>

      <section aria-live="polite" className="mx-auto mt-8 max-w-xl px-6">
        <div className="niche border border-border px-6 py-10 text-center">
          <MapPin aria-hidden strokeWidth={1} className="mx-auto size-8 text-gold-deep" />
          {q && place.isPending ? (
            <h2 className="mt-5 text-2xl text-primary">Finding “{q}”…</h2>
          ) : q && !place.data ? (
            <>
              <h2 className="mt-5 text-2xl text-primary">We could not find “{q}”</h2>
              <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted-foreground">
                {place.isError
                  ? "The place search is unavailable just now. Please try again shortly."
                  : "Check the spelling, or try a nearby town or a postcode."}
              </p>
            </>
          ) : q || here ? (
            <>
              <h2 className="mt-5 text-2xl text-primary">
                Be one of the first bakeries in your area
              </h2>
              <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted-foreground">
                No bakeries are listed near {q ? (place.data?.name ?? q) : "you"} yet. The map shows
                the area you searched, with no pins because there are no listings.
              </p>
              <Link to="/partners" className={btn({ variant: "gold", className: "mt-7" })}>
                See partner plans
              </Link>
            </>
          ) : (
            <>
              <h2 className="mt-5 text-2xl text-primary">
                Be one of the first bakeries in your area
              </h2>
              <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted-foreground">
                No bakeries have been listed so far. Search your area to check, or join as a bakery
                partner so customers can find you here.
              </p>
              <Link to="/partners" className={btn({ variant: "gold", className: "mt-7" })}>
                See partner plans
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-xl px-6 text-center">
        <p className="eyebrow text-gold-deep">For bakeries</p>
        <h2 className="mt-3 text-3xl text-primary">Receive Caked briefs from local clients</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Home bakers, custom bakeries and featured partners can join with a monthly plan. The
          directory stays empty until real bakeries are listed.
        </p>
        <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/partners" className={btn({ variant: "solid" })}>
            For Bakeries
          </Link>
          <Link to="/creations" className={btn({ variant: "outline" })}>
            Open My Creations
          </Link>
        </div>
      </section>
    </div>
  );
}

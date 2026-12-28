import { createFileRoute, Link } from "@tanstack/react-router";

import cakeFloral from "@/assets/cake-floral.jpg";
import cakeHeart from "@/assets/cake-heart.jpg";
import cakeMoodboard from "@/assets/cake-moodboard.jpg";
import cakePiping from "@/assets/cake-piping.jpg";
import cakeRuffle from "@/assets/cake-ruffle.jpg";
import cakeVintage from "@/assets/cake-vintage.jpg";
import heroCake from "@/assets/hero-cake.jpg";
import { btn } from "@/components/atelier";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Caked — Bespoke cake design studio" },
      {
        name: "description",
        content:
          "Design a bespoke cake tier by tier, combine ideas from your own reference photos and keep every creation in one refined Caked studio.",
      },
      { property: "og:title", content: "Caked — Bespoke cake design studio" },
      {
        property: "og:description",
        content:
          "Design a bespoke cake tier by tier and gather your inspiration in one refined Caked studio.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const CHAPTERS = [
  {
    numeral: "I",
    title: "Compose",
    text: "Choose a silhouette, stack the tiers and dress them in frosting, piping, florals and ribbon — watching the cake take shape as you go.",
  },
  {
    numeral: "II",
    title: "Gather",
    text: "Bring up to five photographs you love and mark exactly what to borrow from each: the piping of one, the palette of another.",
  },
  {
    numeral: "III",
    title: "Keep",
    text: "Every composition is saved to your own collection, ready to refine or to carry to the baker of your choosing.",
  },
] as const;

const GALLERY = [
  { src: cakeHeart, title: "Le Cœur Vintage", note: "Heart · Lambeth swags · satin bow" },
  { src: cakeFloral, title: "La Couronne", note: "Fondant · gold leaf · peony crown" },
  {
    src: cakeVintage,
    title: "La Belle Époque",
    note: "Round · vintage buttercream · Lambeth swags",
  },
  { src: cakeRuffle, title: "La Ballerine", note: "Ruffled buttercream · pearls · berries" },
] as const;

function Index() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-burgundy-deep text-primary-foreground lg:grid lg:grid-cols-2">
        <div className="absolute inset-0 -z-10 lg:static lg:z-0 lg:order-2 lg:h-[calc(100svh-6.25rem)]">
          <img
            src={heroCake}
            alt="Three-tier ivory cake with Lambeth piping and burgundy garden roses on a gold stand"
            fetchPriority="high"
            width={1152}
            height={1440}
            className="size-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-burgundy-deep via-burgundy-deep/45 to-burgundy-deep/5 lg:hidden" />
        </div>
        <div className="flex min-h-[calc(100svh-5.5rem)] flex-col justify-end px-6 pb-12 pt-48 lg:min-h-0 lg:justify-center lg:px-16 lg:py-20">
          <p className="eyebrow text-gold">Maison de création pâtissière</p>
          <h1 className="mt-5 text-[2.9rem] leading-[0.98] sm:text-6xl lg:text-7xl">
            The cake you imagine, <em className="font-normal text-gold">composed</em> by you.
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-primary-foreground/80">
            A design studio for bespoke cakes. Shape every tier, every swag of piping and every
            bloom — then keep your creation.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/studio" className={btn({ variant: "gold" })}>
              Enter the Design Studio
            </Link>
            <Link to="/lab" className={btn({ variant: "ivory" })}>
              Open the Inspiration Lab
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
        <p className="eyebrow text-center text-gold-deep">The Caked method</p>
        <h2 className="mx-auto mt-4 max-w-xl text-center text-4xl leading-tight text-primary lg:text-5xl">
          Three quiet steps to a cake entirely your own
        </h2>
        <ol className="mt-12 grid gap-10 lg:grid-cols-3 lg:gap-14">
          {CHAPTERS.map((c) => (
            <li key={c.numeral} className="border-t border-gold pt-6">
              <p className="font-display text-3xl italic text-gold-deep">{c.numeral}</p>
              <h3 className="mt-2 text-2xl text-primary">{c.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{c.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Feature
        image={cakePiping}
        alt="A pastry chef piping ivory shell borders onto a burgundy cake"
        eyebrow="Design Studio"
        title="Every detail, decided by hand"
        text="Shapes, tiers, flavours, frostings, colours, piping, flowers, ribbons, textures and finishing touches — arranged as a couturier would dress a gown."
        to="/studio"
        cta="Begin a design"
      />
      <Feature
        flip
        image={cakeMoodboard}
        alt="A cake designer's mood board with photographs, ribbon and gold piping tips"
        eyebrow="Inspiration Lab"
        title="Borrow the best of what you love"
        text="Upload your reference photographs, draw out their colours and choose the single elements worth combining into one vision."
        to="/lab"
        cta="Build a mood board"
      />

      <section className="bg-secondary px-6 py-16 lg:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow text-center text-gold-deep">Caked notes</p>
          <h2 className="mt-4 text-center text-4xl text-primary lg:text-5xl">
            Styles to stir the imagination
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-x-6">
            {GALLERY.map((g, i) => (
              <li key={g.title} className={i % 2 ? "mt-8 lg:mt-12" : ""}>
                <img
                  src={g.src}
                  alt={`${g.title} — ${g.note}`}
                  loading="lazy"
                  width={1104}
                  height={1472}
                  className="aspect-3/4 w-full object-cover shadow-atelier"
                />
                <h3 className="mt-4 text-xl italic text-primary">{g.title}</h3>
                <p className="mt-1 text-xs leading-relaxed tracking-wide text-muted-foreground">
                  {g.note}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-12 text-center">
            <Link to="/studio" className={btn({ variant: "solid" })}>
              Compose your own
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Feature({
  image,
  alt,
  eyebrow,
  title,
  text,
  to,
  cta,
  flip,
}: {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  text: string;
  to: "/studio" | "/lab";
  cta: string;
  flip?: boolean;
}) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-8 px-6 pb-16 lg:grid-cols-2 lg:gap-20 lg:pb-24">
      <img
        src={image}
        alt={alt}
        loading="lazy"
        width={1152}
        height={1440}
        className={`aspect-4/5 w-full object-cover shadow-atelier ${flip ? "lg:order-2" : ""}`}
      />
      <div>
        <p className="eyebrow text-gold-deep">{eyebrow}</p>
        <h2 className="mt-4 text-4xl leading-tight text-primary lg:text-5xl">{title}</h2>
        <p className="mt-5 max-w-md leading-relaxed text-muted-foreground">{text}</p>
        <Link to={to} className={btn({ variant: "outline", className: "mt-8" })}>
          {cta}
        </Link>
      </div>
    </section>
  );
}

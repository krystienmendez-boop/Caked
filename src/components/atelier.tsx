import { cva } from "class-variance-authority";
import type { ReactNode } from "react";

export const btn = cva(
  "inline-flex h-12 items-center justify-center gap-2 px-7 text-[0.68rem] font-medium uppercase tracking-[0.24em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        solid: "bg-primary text-primary-foreground hover:bg-burgundy-deep",
        gold: "bg-gold text-accent-foreground hover:bg-gold/85",
        outline: "border border-primary/35 text-primary hover:border-primary hover:bg-primary/5",
        ivory:
          "border border-primary-foreground/45 text-primary-foreground hover:bg-primary-foreground/10",
        quiet: "h-10 px-3 text-muted-foreground hover:text-primary",
      },
    },
    defaultVariants: { variant: "solid" },
  },
);

export function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto max-w-2xl px-6 pb-8 pt-10 text-center lg:pt-16">
      <p className="eyebrow text-gold-deep">{eyebrow}</p>
      <h1 className="mt-4 text-4xl leading-[1.05] text-primary sm:text-5xl">{title}</h1>
      <div aria-hidden className="mx-auto mt-6 h-px w-14 bg-gold" />
      {children ? (
        <p className="mt-6 text-base leading-relaxed text-muted-foreground">{children}</p>
      ) : null}
    </header>
  );
}

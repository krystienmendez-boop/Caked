import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/studio", label: "Design Studio" },
  { to: "/lab", label: "Inspiration Lab" },
  { to: "/creations", label: "My Creations" },
  { to: "/bakery", label: "Find a Bakery" },
  { to: "/partners", label: "For Bakeries" },
] as const;

export function SiteHeader() {
  const pathname = useLocation({ select: (l) => l.pathname });
  const nav = useRef<HTMLElement>(null);

  // On narrow screens the bar scrolls sideways; keep the current page's tab in view.
  useEffect(() => {
    const bar = nav.current;
    const active = bar?.querySelector<HTMLElement>("[data-status='active']");
    if (!bar || !active) return;
    bar.scrollTo({
      left: active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/95 backdrop-blur-md">
      <div className="flex h-12 items-center justify-center px-5 lg:h-14">
        <Link
          to="/"
          className="font-display text-[1.3rem] font-medium tracking-[0.32em] text-primary lg:text-2xl"
        >
          CAKED
        </Link>
      </div>
      <nav
        ref={nav}
        aria-label="Main"
        className="no-scrollbar relative flex h-10 items-stretch gap-6 overflow-x-auto border-t border-border/60 px-5 sm:justify-center sm:gap-9 lg:h-11"
      >
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === "/" }}
            className="flex shrink-0 items-center border-b-2 border-transparent text-[0.64rem] font-normal uppercase tracking-[0.2em] whitespace-nowrap text-muted-foreground transition-colors hover:text-primary data-[status=active]:border-gold data-[status=active]:text-primary"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-burgundy-deep px-6 py-14 text-center text-primary-foreground">
      <p className="font-display text-2xl tracking-[0.32em]">CAKED</p>
      <p className="eyebrow mt-4 text-gold">Maison de création pâtissière</p>
      <p className="mx-auto mt-6 max-w-sm text-sm text-primary-foreground/70">
        A design studio for cakes worth remembering. Compose, collect and keep your ideas.
      </p>
      <nav
        aria-label="Footer"
        className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
      >
        <Link to="/bakery" className="eyebrow text-gold hover:text-primary-foreground">
          Find a Bakery
        </Link>
        <Link to="/partners" className="eyebrow text-gold hover:text-primary-foreground">
          For Bakeries
        </Link>
      </nav>
    </footer>
  );
}

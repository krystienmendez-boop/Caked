import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

/** Records a first-party page view. Renders nothing. */
export function VisitTracker() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (pathname === "/owner-stats" || pathname === "/owner-stats/" || last.current === pathname)
      return;
    last.current = pathname;
    const body = JSON.stringify({
      path: pathname,
      referrer: document.referrer || null,
    });
    void fetch("/api/collect-visit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname]);

  return null;
}

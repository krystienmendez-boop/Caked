import "./lib/error-capture";

import {
  COLLECT_PATH,
  clientIp,
  loadSummary,
  notFoundResponse,
  isStatsPath,
  normalizeOwnerKey,
  ownerToken,
  recordVisit,
  statsHtml,
  tokensMatch,
} from "./lib/analytics";
import {
  APPLY_PATH,
  loadPartnerApplications,
  savePartnerApplication,
} from "./lib/partner-applications";
import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
async function handleAnalytics(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (url.pathname === COLLECT_PATH) {
    if (request.method !== "POST") return notFoundResponse();
    try {
      const body = (await request.json()) as { path?: unknown; referrer?: unknown };
      const path = typeof body.path === "string" ? body.path : "";
      const referrer =
        typeof body.referrer === "string" ? body.referrer : request.headers.get("referer");
      await recordVisit({
        path,
        referrer,
        ip: clientIp(request),
        ua: request.headers.get("user-agent") ?? "",
      });
    } catch (error) {
      console.error(error);
    }
    return new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  }
  if (url.pathname === APPLY_PATH) {
    if (request.method !== "POST") return notFoundResponse();
    try {
      const body = (await request.json()) as Record<string, unknown>;
      const result = await savePartnerApplication({
        bakeryName: typeof body.bakeryName === "string" ? body.bakeryName : "",
        presence: typeof body.presence === "string" ? body.presence : "",
        cityState: typeof body.cityState === "string" ? body.cityState : "",
        email: typeof body.email === "string" ? body.email : "",
        tier: typeof body.tier === "string" ? body.tier : "",
        honeypot: typeof body.companyFax === "string" ? body.companyFax : "",
        ip: clientIp(request),
      });
      if (!result.ok) {
        return Response.json({ ok: false, error: result.error }, { status: result.status });
      }
      return Response.json({ ok: true }, { status: 200, headers: { "cache-control": "no-store" } });
    } catch (error) {
      console.error(error);
      return Response.json(
        { ok: false, error: "The application could not be saved. Please try again." },
        { status: 503 },
      );
    }
  }
  if (isStatsPath(url.pathname)) {
    const expected = ownerToken();
    const given = normalizeOwnerKey(url.searchParams.get("key") ?? "");
    if (!expected || !tokensMatch(given, expected)) return notFoundResponse();
    try {
      const summary = await loadSummary();
      const applications = await loadPartnerApplications();
      return new Response(statsHtml(summary, applications), {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "x-robots-tag": "noindex, nofollow, noarchive",
          "cache-control": "no-store",
        },
      });
    } catch (error) {
      console.error(error);
      return new Response("Stats unavailable", { status: 503 });
    }
  }
  return null;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const analytics = await handleAnalytics(request);
      if (analytics) return analytics;
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};

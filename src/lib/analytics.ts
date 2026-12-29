// First-party visit counting. Raw IP addresses are never stored.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { sql } from "./db";

export const STATS_PATH = "/owner-stats";

export function isStatsPath(pathname: string): boolean {
  return pathname === STATS_PATH || pathname === `${STATS_PATH}/`;
}

/** Copying the token can pick up spaces or a trailing slash. */
export function normalizeOwnerKey(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export const COLLECT_PATH = "/api/collect-visit";

const TRACKED_PATHS = new Set(["/", "/studio", "/lab", "/creations", "/bakery", "/partners"]);

export function normalizePath(raw: string): string | null {
  try {
    const url = raw.startsWith("http") ? new URL(raw) : new URL(raw, "https://caked.local");
    const path = url.pathname.replace(/\/+$/, "") || "/";
    return TRACKED_PATHS.has(path) ? path : null;
  } catch {
    return null;
  }
}

export function referrerHost(raw: string | null | undefined): string {
  if (!raw) return "direct";
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === "caked.local" || host.endsWith("caked.apps.grok.bot")) return "direct";
    return host.slice(0, 120);
  } catch {
    return "direct";
  }
}

export function hashVisitor(salt: string, day: string, ip: string, ua: string): string {
  return createHash("sha256").update(`${salt}\n${day}\n${ip}\n${ua}`).digest("hex");
}

export function tokensMatch(given: string, expected: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

export function ownerToken(): string {
  return normalizeOwnerKey(process.env.CAKED_OWNER_STATS_TOKEN ?? "");
}

export function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

export async function analyticsMeta(key: string): Promise<string> {
  const rows = await sql<{ value: string }>("select value from analytics_meta where key = $1", [
    key,
  ]);
  if (rows[0]?.value) return rows[0].value;
  const value = randomBytes(32).toString("hex");
  await sql(
    "insert into analytics_meta (key, value) values ($1, $2) on conflict (key) do nothing",
    [key, value],
  );
  const again = await sql<{ value: string }>("select value from analytics_meta where key = $1", [
    key,
  ]);
  return again[0]?.value ?? value;
}

export async function recordVisit(input: {
  path: string;
  referrer: string | null;
  ip: string;
  ua: string;
}): Promise<boolean> {
  const path = normalizePath(input.path);
  if (!path) return false;
  const day = new Date().toISOString().slice(0, 10);
  const dailySalt = await analyticsMeta(`daily-salt:${day}`);
  const stableSalt = await analyticsMeta("stable-salt");
  const ua = input.ua.slice(0, 180);
  await sql(
    `insert into analytics_hits (day, path, referrer, daily_visitor, stable_visitor)
     values ($1::date, $2, $3, $4, $5)`,
    [
      day,
      path,
      referrerHost(input.referrer),
      hashVisitor(dailySalt, day, input.ip, ua),
      hashVisitor(stableSalt, "all", input.ip, ua),
    ],
  );
  return true;
}

export interface AnalyticsSummary {
  today: { pageviews: number; visitors: number };
  last7: { pageviews: number; visitors: number };
  last30: { pageviews: number; visitors: number };
  allTime: { pageviews: number; visitors: number };
  pages: { path: string; pageviews: number }[];
  referrers: { referrer: string; pageviews: number }[];
}

async function windowStats(days: number | null): Promise<{ pageviews: number; visitors: number }> {
  const rows =
    days === null
      ? await sql<{ pageviews: string; visitors: string }>(
          "select count(*)::text as pageviews, count(distinct stable_visitor)::text as visitors from analytics_hits",
        )
      : await sql<{ pageviews: string; visitors: string }>(
          `select count(*)::text as pageviews, count(distinct stable_visitor)::text as visitors
           from analytics_hits where day >= (current_date - ($1::int - 1))`,
          [days],
        );
  return {
    pageviews: Number(rows[0]?.pageviews ?? 0),
    visitors: Number(rows[0]?.visitors ?? 0),
  };
}

export async function loadSummary(): Promise<AnalyticsSummary> {
  const todayRows = await sql<{ pageviews: string; visitors: string }>(
    `select count(*)::text as pageviews, count(distinct daily_visitor)::text as visitors
     from analytics_hits where day = current_date`,
  );
  const pages = await sql<{ path: string; pageviews: string }>(
    "select path, count(*)::text as pageviews from analytics_hits group by path order by count(*) desc, path asc limit 20",
  );
  const referrers = await sql<{ referrer: string; pageviews: string }>(
    "select referrer, count(*)::text as pageviews from analytics_hits group by referrer order by count(*) desc, referrer asc limit 20",
  );
  return {
    today: {
      pageviews: Number(todayRows[0]?.pageviews ?? 0),
      visitors: Number(todayRows[0]?.visitors ?? 0),
    },
    last7: await windowStats(7),
    last30: await windowStats(30),
    allTime: await windowStats(null),
    pages: pages.map((row) => ({ path: row.path, pageviews: Number(row.pageviews) })),
    referrers: referrers.map((row) => ({
      referrer: row.referrer,
      pageviews: Number(row.pageviews),
    })),
  };
}

export function statsHtml(
  summary: AnalyticsSummary,
  applications: {
    createdAt: string;
    bakeryName: string;
    presence: string;
    cityState: string;
    email: string;
    planName: string;
    price: number;
  }[] = [],
): string {
  const card = (label: string, views: number, visitors: number) =>
    `<article><p>${label}</p><strong>${views}</strong><span>${visitors} unique visitors</span></article>`;
  const rows = (items: { label: string; pageviews: number }[]) =>
    items.length
      ? items
          .map((item) => `<tr><td>${escapeHtml(item.label)}</td><td>${item.pageviews}</td></tr>`)
          .join("")
      : `<tr><td colspan="2">None yet</td></tr>`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Owner stats</title>
  <style>
    body { margin: 0; font-family: Georgia, serif; background: #f6f0e6; color: #4a1220; }
    main { max-width: 880px; margin: 0 auto; padding: 32px 20px 64px; }
    h1 { font-weight: 500; }
    .cards { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); }
    article { background: #fffaf3; border: 1px solid #e4d3b0; padding: 16px; }
    article p, article span { display: block; margin: 0; font-family: sans-serif; font-size: 12px; letter-spacing: .12em; text-transform: uppercase; color: #8a6a32; }
    article strong { display: block; font-size: 36px; margin: 8px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; background: #fffaf3; }
    th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #eadcc4; font-family: sans-serif; }
  </style>
</head>
<body>
  <main>
    <h1>Private visitor stats</h1>
    <div class="cards">
      ${card("Today", summary.today.pageviews, summary.today.visitors)}
      ${card("Last 7 days", summary.last7.pageviews, summary.last7.visitors)}
      ${card("Last 30 days", summary.last30.pageviews, summary.last30.visitors)}
      ${card("All time", summary.allTime.pageviews, summary.allTime.visitors)}
    </div>
    <h2>Top pages</h2>
    <table><thead><tr><th>Page</th><th>Views</th></tr></thead><tbody>${rows(summary.pages.map((p) => ({ label: p.path, pageviews: p.pageviews })))}</tbody></table>
    <h2>Referrers</h2>
    <table><thead><tr><th>Source</th><th>Views</th></tr></thead><tbody>${rows(summary.referrers.map((p) => ({ label: p.referrer, pageviews: p.pageviews })))}</tbody></table>
    <h2>Bakery applications</h2>
    <table>
      <thead><tr><th>Received</th><th>Bakery</th><th>Instagram or website</th><th>City and state</th><th>Email</th><th>Plan</th></tr></thead>
      <tbody>${
        applications.length
          ? applications
              .map(
                (item) =>
                  `<tr><td>${escapeHtml(item.createdAt)}</td><td>${escapeHtml(item.bakeryName)}</td><td>${escapeHtml(item.presence)}</td><td>${escapeHtml(item.cityState)}</td><td>${escapeHtml(item.email)}</td><td>${escapeHtml(`${item.planName} · $${item.price}/mo`)}</td></tr>`,
              )
              .join("")
          : `<tr><td colspan="6">None yet</td></tr>`
      }</tbody>
    </table>
  </main>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function notFoundResponse(): Response {
  return new Response("Not found", {
    status: 404,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "x-robots-tag": "noindex, nofollow, noarchive",
      "cache-control": "no-store",
    },
  });
}

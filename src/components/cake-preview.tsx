import { useId, type ReactNode } from "react";

import { FLAVORS, describeDesign, type CakeDesign, type FlowerId, type ShapeId } from "@/lib/cake";

type Pt = readonly [number, number];
interface Tier {
  x: number;
  y: number;
  w: number;
  h: number;
  ry: number;
}

const CX = 160;
const BASE_Y = 312;
const GOLD = "#c9a45c";
const GOLD_LIGHT = "#ecd9a0";
const LEAF = "#7c8b68";
const DRIP = "#3a2016";

// Seeded so the server and the browser draw the same flecks and pearls.
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isFlat = (shape: ShapeId) => shape === "square" || shape === "rectangle";

/** How far the front edge of a tier dips at position t (0 left, 1 right), as a share of ry. */
function front(shape: ShapeId, t: number): number {
  const u = 2 * t - 1;
  const arc = Math.sqrt(Math.max(0, 1 - u * u));
  if (isFlat(shape)) return 0;
  if (shape === "heart") return 0.72 * arc + 0.38 * (1 - Math.abs(u));
  return arc;
}

function back(shape: ShapeId, t: number): number {
  const u = 2 * t - 1;
  if (shape === "heart") return 1.2 * Math.sqrt(Math.max(0, 1 - (2 * Math.abs(u) - 1) ** 2));
  return front(shape, t);
}

function samples(shape: ShapeId): number[] {
  if (isFlat(shape)) return [0, 1];
  return Array.from({ length: 37 }, (_, k) => (1 - Math.cos((Math.PI * k) / 36)) / 2);
}

function layout(n: number, shape: ShapeId): Tier[] {
  const baseW = n === 1 ? 188 : n === 2 ? 200 : 218;
  const step = n === 2 ? 64 : n === 3 ? 54 : n === 4 ? 40 : 32;
  const h = [100, 78, 66, 54, 46][n - 1] ?? 46;
  return Array.from({ length: n }, (_, i) => {
    const w = (baseW - i * step) * (shape === "square" ? 0.84 : shape === "rectangle" ? 1.08 : 1);
    const lift = isFlat(shape) ? i * (shape === "square" ? 6 : 4) : 0;
    return { x: CX - w / 2, y: BASE_Y - (i + 1) * h - lift, w, h, ry: w * 0.085 };
  });
}

const edge = (tier: Tier, shape: ShapeId, yOff: number): Pt[] =>
  samples(shape).map(
    (t) => [tier.x + t * tier.w, tier.y + yOff + front(shape, t) * tier.ry] as const,
  );

function topFace(tier: Tier, shape: ShapeId): Pt[] {
  const f = edge(tier, shape, 0);
  if (isFlat(shape)) {
    const depth = shape === "square" ? 13 : 9;
    const inset = shape === "square" ? 16 : 11;
    return [...f, [tier.x + tier.w - inset, tier.y - depth], [tier.x + inset, tier.y - depth]];
  }
  const b = samples(shape)
    .map((t) => [tier.x + t * tier.w, tier.y - back(shape, t) * tier.ry] as const)
    .reverse();
  return [...f, ...b];
}

const poly = (pts: readonly Pt[]) =>
  pts.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
const band = (tier: Tier, shape: ShapeId, from: number, to: number) =>
  poly([...edge(tier, shape, from), ...edge(tier, shape, to).reverse()]);

function along(tier: Tier, shape: ShapeId, yOff: number, spacing: number, inset = 0.5): Pt[] {
  const n = Math.max(3, Math.round(tier.w / spacing));
  return Array.from({ length: n + (inset === 0 ? 1 : 0) }, (_, i) => {
    const t = (i + inset) / n;
    return [tier.x + t * tier.w, tier.y + yOff + front(shape, t) * tier.ry] as const;
  });
}

function Bloom({
  x,
  y,
  r,
  type,
  color,
}: {
  x: number;
  y: number;
  r: number;
  type: FlowerId;
  color: string;
}) {
  const ring = (count: number, dist: number, render: (a: number, i: number) => ReactNode) =>
    Array.from({ length: count }, (_, i) => {
      const a = (i / count) * 360;
      const rad = (a * Math.PI) / 180;
      return (
        <g
          key={`${count}-${i}`}
          transform={`translate(${(Math.cos(rad) * dist).toFixed(1)} ${(Math.sin(rad) * dist).toFixed(1)}) rotate(${a + 90})`}
        >
          {render(a, i)}
        </g>
      );
    });
  const line = "rgba(0,0,0,0.2)";
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <ellipse
        cx={-r * 0.95}
        cy={r * 0.25}
        rx={r * 0.75}
        ry={r * 0.3}
        fill={LEAF}
        transform={`rotate(-28 ${-r * 0.95} ${r * 0.25})`}
      />
      <ellipse
        cx={r * 0.9}
        cy={r * 0.4}
        rx={r * 0.7}
        ry={r * 0.28}
        fill={LEAF}
        transform={`rotate(32 ${r * 0.9} ${r * 0.4})`}
      />
      {type === "rose" && (
        <>
          <circle r={r} fill={color} stroke={line} strokeWidth={0.6} />
          <circle r={r} fill="#fff" opacity={0.08} />
          <g fill="none" stroke={line} strokeWidth={0.9} strokeLinecap="round">
            <path
              d={`M ${-0.72 * r} ${0.1 * r} A ${0.72 * r} ${0.72 * r} 0 0 1 ${0.5 * r} ${-0.52 * r}`}
            />
            <path
              d={`M ${0.62 * r} ${0} A ${0.62 * r} ${0.62 * r} 0 0 1 ${-0.3 * r} ${0.54 * r}`}
            />
            <path
              d={`M ${-0.36 * r} ${-0.1 * r} A ${0.38 * r} ${0.38 * r} 0 1 1 ${0.1 * r} ${0.36 * r}`}
            />
          </g>
          <circle r={r * 0.15} fill="#000" opacity={0.22} />
        </>
      )}
      {type === "peony" && (
        <>
          {ring(8, r * 0.58, () => (
            <circle r={r * 0.5} fill={color} stroke="rgba(0,0,0,0.14)" strokeWidth={0.6} />
          ))}
          {ring(6, r * 0.3, () => (
            <g>
              <circle r={r * 0.38} fill={color} stroke="rgba(0,0,0,0.14)" strokeWidth={0.6} />
              <circle r={r * 0.38} fill="#fff" opacity={0.14} />
            </g>
          ))}
          <circle r={r * 0.2} fill={GOLD_LIGHT} />
        </>
      )}
      {type === "anemone" && (
        <>
          {ring(6, r * 0.5, () => (
            <ellipse
              rx={r * 0.36}
              ry={r * 0.56}
              fill={color}
              stroke="rgba(0,0,0,0.16)"
              strokeWidth={0.6}
            />
          ))}
          <circle
            r={r * 0.38}
            fill="none"
            stroke="#241318"
            strokeWidth={1.4}
            strokeDasharray="0.8 2"
          />
          <circle r={r * 0.26} fill="#241318" />
        </>
      )}
      {type === "meadow" && (
        <>
          {ring(5, r * 0.5, () => (
            <circle r={r * 0.42} fill={color} stroke="rgba(0,0,0,0.14)" strokeWidth={0.5} />
          ))}
          <circle r={r * 0.3} fill={GOLD_LIGHT} />
        </>
      )}
    </g>
  );
}

function bloomSpots(design: CakeDesign, tiers: Tier[]): { x: number; y: number; r: number }[] {
  const top = tiers[tiers.length - 1];
  const bottom = tiers[0];
  if (!top || !bottom) return [];
  const { shape, placement } = design;
  let spots: { x: number; y: number; r: number }[] = [];
  if (placement === "crown") {
    spots = [
      { x: CX - top.w * 0.22, y: top.y - 3, r: top.w * 0.1 + 4 },
      { x: CX + top.w * 0.25, y: top.y - 2, r: top.w * 0.09 + 3 },
      { x: CX + top.w * 0.02, y: top.y - 8, r: top.w * 0.12 + 6 },
    ];
  } else if (placement === "base") {
    const y = bottom.y + bottom.h;
    spots = [
      { x: bottom.x + 2, y: y + 8, r: 13 },
      { x: bottom.x + 24, y: y + 17, r: 10 },
      { x: bottom.x + bottom.w - 2, y: y + 7, r: 14 },
      { x: bottom.x + bottom.w - 26, y: y + 17, r: 9 },
    ];
  } else {
    const n = tiers.length;
    [...tiers].reverse().forEach((tier, j) => {
      const t = 0.72 - j * (0.46 / Math.max(1, n - 1));
      const x = tier.x + t * tier.w;
      const y = tier.y + front(shape, t) * tier.ry - 5;
      spots.push({ x: x + (j % 2 ? 15 : -15), y: y + 3, r: 8 });
      spots.push({ x, y, r: 12 + (j % 2 ? 0 : 3) });
    });
    spots.push({
      x: bottom.x + bottom.w * 0.14,
      y: bottom.y + bottom.h + front(shape, 0.14) * bottom.ry - 3,
      r: 12,
    });
  }
  if (design.flowers !== "meadow") return spots;
  return spots.flatMap((s, i) => [
    { x: s.x - s.r * 0.6, y: s.y + (i % 2 ? 2 : -2), r: s.r * 0.5 },
    { x: s.x + s.r * 0.55, y: s.y - s.r * 0.25, r: s.r * 0.42 },
    { x: s.x, y: s.y + s.r * 0.45, r: s.r * 0.46 },
  ]);
}

export function CakePreview({ design, className }: { design: CakeDesign; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { shape, frosting, color, accent, texture, piping, ribbon } = design;
  const tiers = layout(design.tiers, shape);
  const top = tiers[tiers.length - 1];
  const bottom = tiers[0];
  const has = (id: CakeDesign["decorations"][number]) => design.decorations.includes(id);
  const plateRx = (bottom?.w ?? 200) / 2 + 26;
  const summary = describeDesign(design)
    .map((r) => `${r.label}: ${r.value}`)
    .join(". ");

  return (
    <svg
      viewBox="0 0 320 400"
      role="img"
      aria-label={`Cake preview. ${summary}`}
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-shade`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={isFlat(shape) ? 0.08 : 0.22} />
          <stop offset="0.2" stopColor="#000" stopOpacity="0.03" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="0.8" stopColor="#000" stopOpacity="0.06" />
          <stop offset="1" stopColor="#000" stopOpacity={isFlat(shape) ? 0.12 : 0.26} />
        </linearGradient>
        <linearGradient id={`${uid}-gloss`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0.14" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.24" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.34" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#a8843f" />
          <stop offset="0.35" stopColor={GOLD_LIGHT} />
          <stop offset="0.7" stopColor={GOLD} />
          <stop offset="1" stopColor="#8f6f33" />
        </linearGradient>
        <filter id={`${uid}-scrape`} x="0" y="0" width="1" height="1">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.016 0.1"
            numOctaves={3}
            seed={11}
            result="n"
          />
          <feColorMatrix
            in="n"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 3.2 0 0 0 -1.15"
            result="m"
          />
          <feComposite in="SourceGraphic" in2="m" operator="in" />
        </filter>
        <pattern id={`${uid}-combed`} width="8" height="5" patternUnits="userSpaceOnUse">
          <line x1="0" x2="8" y1="2" y2="2" stroke="#fff" strokeOpacity="0.4" />
          <line x1="0" x2="8" y1="3.2" y2="3.2" stroke="#000" strokeOpacity="0.1" />
        </pattern>
        <pattern id={`${uid}-pleated`} width="9" height="8" patternUnits="userSpaceOnUse">
          <line x1="3" x2="3" y1="0" y2="8" stroke="#fff" strokeOpacity="0.4" strokeWidth="1.4" />
          <line x1="5" x2="5" y1="0" y2="8" stroke="#000" strokeOpacity="0.12" strokeWidth="1.2" />
        </pattern>
        <pattern id={`${uid}-palette`} width="46" height="30" patternUnits="userSpaceOnUse">
          <g fill="none" strokeLinecap="round" strokeWidth="3.4">
            <path d="M3 9 Q13 2 23 8" stroke="#fff" strokeOpacity="0.42" />
            <path d="M24 22 Q34 15 44 21" stroke="#fff" strokeOpacity="0.32" />
            <path d="M6 24 Q13 19 20 24" stroke="#000" strokeOpacity="0.09" />
            <path d="M28 8 Q36 3 43 9" stroke="#000" strokeOpacity="0.08" />
          </g>
        </pattern>
        <pattern id={`${uid}-ruffle`} width="24" height="11" patternUnits="userSpaceOnUse">
          <path
            d="M0 5 Q6 -1 12 5 T24 5"
            fill="none"
            stroke="#000"
            strokeOpacity="0.16"
            strokeWidth="1.3"
          />
          <path
            d="M0 7 Q6 1 12 7 T24 7"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.45"
            strokeWidth="1.3"
          />
        </pattern>
        <pattern id={`${uid}-stucco`} width="30" height="30" patternUnits="userSpaceOnUse">
          <g fill="#000" fillOpacity="0.14">
            <circle cx="4" cy="6" r="1" />
            <circle cx="17" cy="3" r="0.7" />
            <circle cx="25" cy="12" r="1.2" />
            <circle cx="10" cy="17" r="0.8" />
            <circle cx="21" cy="24" r="1" />
            <circle cx="5" cy="27" r="0.6" />
          </g>
          <g fill="#fff" fillOpacity="0.45">
            <circle cx="12" cy="8" r="1.1" />
            <circle cx="27" cy="4" r="0.7" />
            <circle cx="16" cy="21" r="0.9" />
            <circle cx="2" cy="16" r="0.8" />
          </g>
        </pattern>
      </defs>

      {/* Stand */}
      <ellipse cx={CX} cy={BASE_Y + 76} rx={84} ry={7} fill="#000" opacity={0.1} />
      <path
        d={`M ${CX - 22} ${BASE_Y + 18} Q ${CX - 8} ${BASE_Y + 44} ${CX - 34} ${BASE_Y + 64} L ${CX + 34} ${BASE_Y + 64} Q ${CX + 8} ${BASE_Y + 44} ${CX + 22} ${BASE_Y + 18} Z`}
        fill={`url(#${uid}-gold)`}
      />
      <ellipse cx={CX} cy={BASE_Y + 66} rx={48} ry={7} fill={`url(#${uid}-gold)`} />
      <ellipse cx={CX} cy={BASE_Y + 11} rx={plateRx} ry={21} fill="#8f6f33" />
      <ellipse cx={CX} cy={BASE_Y + 6} rx={plateRx} ry={21} fill={`url(#${uid}-gold)`} />

      {tiers.map((tier, i) => {
        const flavor = FLAVORS.find((f) => f.id === design.flavors[i]) ?? FLAVORS[0];
        const body = band(tier, shape, 0, tier.h);
        const rand = seeded(i * 97 + design.tiers * 13 + 5);
        const inBody = () => {
          const t = 0.08 + rand() * 0.84;
          return [
            tier.x + t * tier.w,
            tier.y + tier.ry + 5 + rand() * Math.max(4, tier.h - tier.ry - 16),
          ] as const;
        };
        return (
          <g key={i}>
            {frosting === "naked" ? (
              <>
                <polygon points={body} fill={flavor.sponge} />
                <polygon points={body} fill={`url(#${uid}-stucco)`} />
                {[1, 2].map((k) => (
                  <polyline
                    key={k}
                    points={poly(edge(tier, shape, (tier.h * k) / 3))}
                    fill="none"
                    stroke={flavor.filling}
                    strokeWidth={5}
                  />
                ))}
                {/* A thin scraped coat: a faint veil, patchy streaks, and a fuller rim where the scraper lifts. */}
                <polygon points={body} fill={color} opacity={0.16} />
                <polygon points={body} fill={color} filter={`url(#${uid}-scrape)`} />
                <polygon points={band(tier, shape, 0, 6)} fill={color} opacity={0.8} />
              </>
            ) : (
              <polygon points={body} fill={color} />
            )}
            {texture !== "smooth" && <polygon points={body} fill={`url(#${uid}-${texture})`} />}
            <polygon points={body} fill={`url(#${uid}-shade)`} />
            {(frosting === "fondant" || frosting === "ganache") && (
              <polygon
                points={body}
                fill={`url(#${uid}-gloss)`}
                opacity={frosting === "ganache" ? 0.9 : 0.4}
              />
            )}
            <polygon points={poly(topFace(tier, shape))} fill={color} />
            <polygon points={poly(topFace(tier, shape))} fill="#fff" opacity={0.2} />

            {has("gold-leaf") &&
              Array.from({ length: 7 }, (_, k) => {
                const [fx, fy] = inBody();
                const s = 2.5 + rand() * 4;
                return (
                  <polygon
                    key={k}
                    points={`${fx - s},${fy} ${fx - s * 0.2},${fy - s * 0.8} ${fx + s},${fy - s * 0.3} ${fx + s * 0.5},${fy + s * 0.7} ${fx - s * 0.4},${fy + s * 0.5}`}
                    fill={k % 2 ? GOLD : GOLD_LIGHT}
                    transform={`rotate(${Math.round(rand() * 90)} ${fx.toFixed(1)} ${fy.toFixed(1)})`}
                  />
                );
              })}
            {has("sugar-pearls") &&
              Array.from({ length: 9 }, (_, k) => {
                const [fx, fy] = inBody();
                return (
                  <circle
                    key={k}
                    cx={fx}
                    cy={fy}
                    r={1.6 + rand() * 1.4}
                    fill="#fbf6ea"
                    stroke="rgba(0,0,0,0.25)"
                    strokeWidth={0.4}
                  />
                );
              })}

            {ribbon !== "none" && (
              <>
                <polygon points={band(tier, shape, tier.h - 17, tier.h - 7)} fill={accent} />
                <polygon
                  points={band(tier, shape, tier.h - 17, tier.h - 7)}
                  fill={ribbon === "velvet" ? "#000" : `url(#${uid}-gloss)`}
                  opacity={ribbon === "velvet" ? 0.22 : 0.8}
                />
                <polygon
                  points={band(tier, shape, tier.h - 17, tier.h - 7)}
                  fill={`url(#${uid}-shade)`}
                />
              </>
            )}
            {((ribbon === "bow" && i === 0) || ribbon === "bows") && (
              <g
                transform={`translate(${CX} ${(tier.y + tier.h - 12 + front(shape, 0.5) * tier.ry).toFixed(1)})`}
                fill={accent}
                stroke="rgba(0,0,0,0.25)"
                strokeWidth={0.7}
              >
                <path d="M-2 0 L-9 20 L-4 17 L0 22 Z" />
                <path d="M2 0 L9 20 L4 17 L0 22 Z" />
                <path d="M0 0 C-8 -13 -24 -11 -22 0 C-24 10 -8 10 0 0 Z" />
                <path d="M0 0 C8 -13 24 -11 22 0 C24 10 8 10 0 0 Z" />
                <rect x={-4} y={-4.5} width={8} height={9} rx={2.5} />
              </g>
            )}

            {piping === "shell" &&
              along(tier, shape, tier.h - 2, 9).map(([px, py], k) => (
                <ellipse
                  key={k}
                  cx={px}
                  cy={py}
                  rx={5.6}
                  ry={4}
                  fill={accent}
                  stroke="rgba(0,0,0,0.18)"
                  strokeWidth={0.6}
                />
              ))}
            {piping === "pearls" &&
              along(tier, shape, tier.h - 2, 7.5).map(([px, py], k) => (
                <g key={k}>
                  <circle
                    cx={px}
                    cy={py}
                    r={3.3}
                    fill={accent}
                    stroke="rgba(0,0,0,0.2)"
                    strokeWidth={0.5}
                  />
                  <circle cx={px - 1} cy={py - 1} r={0.9} fill="#fff" opacity={0.7} />
                </g>
              ))}
            {piping === "beaded" &&
              [tier.h - 2, 3].map((yo) =>
                along(tier, shape, yo, 4.6).map(([px, py], k) => (
                  <circle
                    key={`${yo}-${k}`}
                    cx={px}
                    cy={py}
                    r={1.9}
                    fill={accent}
                    stroke="rgba(0,0,0,0.22)"
                    strokeWidth={0.4}
                  />
                )),
              )}
            {piping === "dots" &&
              [0.28, 0.52, 0.76].map((share, row) =>
                along(tier, shape, tier.h * share, 17, row % 2 ? 0.5 : 0.25).map(([px, py], k) => (
                  <circle
                    key={`${row}-${k}`}
                    cx={px}
                    cy={py}
                    r={1.7}
                    fill={accent}
                    stroke="rgba(0,0,0,0.22)"
                    strokeWidth={0.4}
                  />
                )),
              )}
            {piping === "rosettes" &&
              along(tier, shape, -1, 14).map(([px, py], k) => (
                <g key={k} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)})`}>
                  <circle r={6.6} fill={accent} stroke="rgba(0,0,0,0.18)" strokeWidth={0.6} />
                  <path
                    d="M-4 0 A4 4 0 1 1 0 4 A2.4 2.4 0 1 1 1.6 0"
                    fill="none"
                    stroke="rgba(0,0,0,0.22)"
                    strokeWidth={0.8}
                  />
                </g>
              ))}
            {piping === "rope" &&
              along(tier, shape, tier.h - 2, 5.5).map(([px, py], k) => (
                <ellipse
                  key={k}
                  cx={px}
                  cy={py}
                  rx={5}
                  ry={2.7}
                  fill={accent}
                  stroke="rgba(0,0,0,0.22)"
                  strokeWidth={0.6}
                  transform={`rotate(-38 ${px.toFixed(1)} ${py.toFixed(1)})`}
                />
              ))}
            {piping === "ruffle" &&
              [tier.h - 9, tier.h - 3].map((yo, row) =>
                along(tier, shape, yo, 11, row ? 0.5 : 0).map(([px, py], k) => (
                  <path
                    key={`${row}-${k}`}
                    d={`M${(px - 6.5).toFixed(1)} ${(py - 2).toFixed(1)} a6.5 7.5 0 0 0 13 0 z`}
                    fill={accent}
                    stroke="rgba(0,0,0,0.2)"
                    strokeWidth={0.6}
                  />
                )),
              )}
            {piping === "scallop" &&
              (() => {
                const nodes = along(tier, shape, 1, 19, 0);
                return nodes.slice(0, -1).map(([ax, ay], k) => {
                  const next = nodes[k + 1];
                  if (!next) return null;
                  const [bx, by] = next;
                  const mx = (ax + bx) / 2;
                  const my = (ay + by) / 2;
                  return (
                    <g key={k}>
                      <path
                        d={`M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${(my + 22).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)} Z`}
                        fill={accent}
                        stroke="rgba(0,0,0,0.2)"
                        strokeWidth={0.6}
                      />
                      <circle cx={mx} cy={my + 14.5} r={1.5} fill="rgba(0,0,0,0.2)" />
                    </g>
                  );
                });
              })()}
            {piping === "lambeth" && (
              <>
                {(() => {
                  const nodes = along(tier, shape, 5, 24, 0);
                  return (
                    <g fill="none" stroke={accent} strokeLinecap="round">
                      {nodes.slice(0, -1).map(([ax, ay], k) => {
                        const next = nodes[k + 1];
                        if (!next) return null;
                        const [bx, by] = next;
                        const mx = (ax + bx) / 2;
                        const my = (ay + by) / 2;
                        return (
                          <g key={k}>
                            <path
                              d={`M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${(my + 15).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`}
                              stroke="rgba(0,0,0,0.2)"
                              strokeWidth={4.4}
                            />
                            <path
                              d={`M${ax.toFixed(1)} ${ay.toFixed(1)} Q${mx.toFixed(1)} ${(my + 15).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`}
                              strokeWidth={3.2}
                            />
                            <path
                              d={`M${ax.toFixed(1)} ${(ay + 3).toFixed(1)} Q${mx.toFixed(1)} ${(my + 25).toFixed(1)} ${bx.toFixed(1)} ${(by + 3).toFixed(1)}`}
                              strokeWidth={1.3}
                            />
                          </g>
                        );
                      })}
                      {nodes.map(([ax, ay], k) => (
                        <circle
                          key={k}
                          cx={ax}
                          cy={ay}
                          r={2.8}
                          fill={accent}
                          stroke="rgba(0,0,0,0.2)"
                          strokeWidth={0.5}
                        />
                      ))}
                    </g>
                  );
                })()}
                {along(tier, shape, tier.h - 2, 9).map(([px, py], k) => (
                  <ellipse
                    key={k}
                    cx={px}
                    cy={py}
                    rx={5.2}
                    ry={3.6}
                    fill={accent}
                    stroke="rgba(0,0,0,0.18)"
                    strokeWidth={0.6}
                  />
                ))}
              </>
            )}
          </g>
        );
      })}

      {top && has("drip") && (
        <g fill={DRIP}>
          <polygon points={poly(topFace(top, shape))} />
          <polygon points={band(top, shape, -1, 6)} />
          {(() => {
            const rand = seeded(41 + design.tiers);
            return along(top, shape, 2, 12).map(([px, py], k) => {
              const len = 7 + rand() * Math.min(24, top.h * 0.5);
              return <rect key={k} x={px - 3.2} y={py} width={6.4} height={len} rx={3.2} />;
            });
          })()}
          <polygon points={poly(topFace(top, shape))} fill="#fff" opacity={0.08} />
        </g>
      )}

      {top &&
        has("macarons") &&
        [-1, 0, 1].map((k) => (
          <g
            key={k}
            transform={`translate(${CX + k * 24 - 4} ${(top.y - 9 - (k === 0 ? 3 : 0)).toFixed(1)})`}
          >
            <ellipse
              cy={4}
              rx={11}
              ry={4.6}
              fill={k === 0 ? design.bloom : accent}
              stroke="rgba(0,0,0,0.2)"
              strokeWidth={0.5}
            />
            <rect x={-10} y={-1.6} width={20} height={4} fill="#fbf2e4" />
            <ellipse
              cy={-3}
              rx={11}
              ry={4.6}
              fill={k === 0 ? design.bloom : accent}
              stroke="rgba(0,0,0,0.2)"
              strokeWidth={0.5}
            />
            <ellipse cx={-3} cy={-4.4} rx={4} ry={1.2} fill="#fff" opacity={0.3} />
          </g>
        ))}

      {top &&
        has("berries") &&
        (() => {
          const rand = seeded(73);
          const hues = ["#a3213f", "#7c1531", "#2f2a4d", "#c0375a", "#3b1d3a"];
          return Array.from({ length: 10 }, (_, k) => {
            const bx = CX + (rand() - 0.5) * top.w * 0.6;
            const by = top.y - 1 - rand() * 7;
            return (
              <g key={k}>
                <circle
                  cx={bx}
                  cy={by}
                  r={4.4 + rand() * 2}
                  fill={hues[k % hues.length] ?? "#a3213f"}
                  stroke="rgba(0,0,0,0.25)"
                  strokeWidth={0.5}
                />
                <circle cx={bx - 1.4} cy={by - 1.6} r={1.1} fill="#fff" opacity={0.45} />
              </g>
            );
          });
        })()}

      {design.flowers !== "none" &&
        bloomSpots(design, tiers).map((s, k) => (
          <Bloom key={k} x={s.x} y={s.y} r={s.r} type={design.flowers} color={design.bloom} />
        ))}
    </svg>
  );
}

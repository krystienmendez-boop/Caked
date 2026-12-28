// The 3D cake for the Perspective Studio. Browser only: load it with React.lazy.
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type MutableRefObject,
  type RefObject,
} from "react";
import * as THREE from "three";

import { seeded } from "@/components/cake-preview";
import { FLAVORS, type CakeDesign, type FlowerId, type ShapeId } from "@/lib/cake";

type Pt = readonly [number, number];
interface Edge {
  x: number;
  z: number;
  nx: number;
  nz: number;
}
interface Bead {
  p: [number, number, number];
  s: [number, number, number];
  ry?: number;
  rz?: number;
  c: string;
}

const GOLD = "#c9a45c";
const LEAF = "#7c8b68";
const DRIP = "#3a2016";
/** How far the cake turns to either side: 90° each way, 180° in all. */
const HALF_TURN = Math.PI / 2;

const isFlat = (shape: ShapeId) => shape === "square" || shape === "rectangle";
const P = (pts: readonly Pt[], i: number): Pt =>
  pts[((i % pts.length) + pts.length) % pts.length] ?? [0, 0];
const shade = (hex: string, f: number) =>
  `#${new THREE.Color(hex).multiplyScalar(f).getHexString()}`;

/** The outline of a tier seen from above; +z faces the viewer. */
function outline(shape: ShapeId, r: number): Pt[] {
  if (shape === "square") {
    const s = r * 0.86;
    return [
      [-s, -s],
      [s, -s],
      [s, s],
      [-s, s],
    ];
  }
  if (shape === "rectangle") {
    const w = r * 1.12;
    const d = r * 0.68;
    return [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ];
  }
  if (shape === "heart") {
    return Array.from({ length: 96 }, (_, k) => {
      const t = (k / 96) * Math.PI * 2;
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [Math.sin(t) ** 3 * r, (-y / 16) * r - 0.16 * r] as const;
    });
  }
  return Array.from({ length: 72 }, (_, k) => {
    const t = (k / 72) * Math.PI * 2;
    return [Math.sin(t) * r, Math.cos(t) * r] as const;
  });
}

function segments(pts: readonly Pt[]) {
  let total = 0;
  const list = pts.map((a, i) => {
    const b = P(pts, i + 1);
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1e-6;
    let nx = dz / len;
    let nz = -dx / len;
    if (nx * (a[0] + b[0]) + nz * (a[1] + b[1]) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const seg = { a, b, len, nx, nz, start: total };
    total += len;
    return seg;
  });
  return { list, total };
}

const countFor = (pts: readonly Pt[], spacing: number) =>
  Math.max(4, Math.round(segments(pts).total / spacing));

/** n points spread evenly around the outline, each with its outward direction. */
function ring(pts: readonly Pt[], n: number, phase = 0): Edge[] {
  const { list, total } = segments(pts);
  return Array.from({ length: n }, (_, k) => {
    const d = (((k + phase) / n) * total) % total;
    const seg = list.find((s) => d < s.start + s.len) ?? list[list.length - 1];
    if (!seg) return { x: 0, z: 0, nx: 0, nz: 1 };
    const t = (d - seg.start) / seg.len;
    return {
      x: seg.a[0] + (seg.b[0] - seg.a[0]) * t,
      z: seg.a[1] + (seg.b[1] - seg.a[1]) * t,
      nx: seg.nx,
      nz: seg.nz,
    };
  });
}

/** The point of the outline in a given direction (0 = straight at the viewer). */
function toward(pts: readonly Pt[], angle: number): Edge {
  const dx = Math.sin(angle);
  const dz = Math.cos(angle);
  let best: Edge = { x: 0, z: 0, nx: 0, nz: 1 };
  let score = -Infinity;
  for (const e of ring(pts, 180)) {
    const len = Math.hypot(e.x, e.z) || 1;
    const s = (e.x * dx + e.z * dz) / len;
    if (s > score) {
      score = s;
      best = e;
    }
  }
  return best;
}

/** The upright side of a tier, or a band around it. */
function wallGeometry(
  pts: readonly Pt[],
  y0: number,
  y1: number,
  smooth: boolean,
  offset = 0,
): THREE.BufferGeometry {
  const { list, total } = segments(pts);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const vertexNormal = (i: number): [number, number] => {
    const a = list[(i - 1 + list.length) % list.length];
    const b = list[i % list.length];
    if (!a || !b) return [0, 1];
    const x = a.nx + b.nx;
    const z = a.nz + b.nz;
    const l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };
  list.forEach((seg, i) => {
    const na = vertexNormal(i);
    const nb = vertexNormal(i + 1);
    const ax = seg.a[0] + na[0] * offset;
    const az = seg.a[1] + na[1] * offset;
    const bx = seg.b[0] + nb[0] * offset;
    const bz = seg.b[1] + nb[1] * offset;
    const ua = seg.start / total;
    const ub = (seg.start + seg.len) / total;
    const A = smooth ? na : ([seg.nx, seg.nz] as const);
    const B = smooth ? nb : ([seg.nx, seg.nz] as const);
    const put = (
      x: number,
      y: number,
      z: number,
      n: readonly [number, number],
      u: number,
      v: number,
    ) => {
      pos.push(x, y, z);
      nor.push(n[0], 0, n[1]);
      uv.push(u, v);
    };
    put(ax, y0, az, A, ua, 0);
    put(bx, y0, bz, B, ub, 0);
    put(bx, y1, bz, B, ub, 1);
    put(ax, y0, az, A, ua, 0);
    put(bx, y1, bz, B, ub, 1);
    put(ax, y1, az, A, ua, 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function capGeometry(pts: readonly Pt[]): THREE.ShapeGeometry {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  return new THREE.ShapeGeometry(shape);
}

/** Paints the frosting of one tier: its colour, texture and, for semi-naked, the cake showing through. */
function frostingTexture(design: CakeDesign, tier: number, repeat: number): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const rand = seeded(tier * 31 + 7);
  if (ctx) {
    if (design.frosting === "naked") {
      const flavour = FLAVORS.find((f) => f.id === design.flavors[tier]) ?? FLAVORS[0];
      ctx.fillStyle = flavour.sponge;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = flavour.filling;
      for (const k of [1, 2]) ctx.fillRect(0, (H * k) / 3 - 8, W, 16);
      ctx.fillStyle = design.color;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(0, 0, W, H);
      for (let k = 0; k < 150; k += 1) {
        ctx.globalAlpha = 0.15 + rand() * 0.5;
        ctx.fillRect(rand() * W - 40, rand() * H, 30 + rand() * 150, 3 + rand() * 16);
      }
      ctx.globalAlpha = 0.85;
      ctx.fillRect(0, 0, W, 16);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = design.color;
      ctx.fillRect(0, 0, W, H);
    }
    const light = "rgba(255,255,255,0.3)";
    const dark = "rgba(0,0,0,0.1)";
    const stroke = (style: string, width: number, draw: () => void) => {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      draw();
      ctx.stroke();
    };
    if (design.texture === "combed") {
      for (let y = 3; y < H; y += 8) {
        ctx.fillStyle = light;
        ctx.fillRect(0, y, W, 2);
        ctx.fillStyle = dark;
        ctx.fillRect(0, y + 3, W, 2);
      }
    } else if (design.texture === "pleated") {
      for (let x = 0; x < W; x += 16) {
        ctx.fillStyle = light;
        ctx.fillRect(x + 4, 0, 3, H);
        ctx.fillStyle = dark;
        ctx.fillRect(x + 9, 0, 3, H);
      }
    } else if (design.texture === "palette") {
      for (let k = 0; k < 70; k += 1) {
        const x = rand() * W;
        const y = rand() * H;
        const w = 30 + rand() * 50;
        stroke(k % 3 ? light : dark, 7, () => {
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + w / 2, y - 14, x + w, y);
        });
      }
    } else if (design.texture === "ruffle") {
      for (let y = 10; y < H; y += 22) {
        for (const [style, dy] of [
          [dark, 0],
          [light, 4],
        ] as const) {
          stroke(style, 3, () => {
            ctx.moveTo(0, y + dy);
            for (let x = 0; x < W; x += 32)
              ctx.quadraticCurveTo(x + 16, y + dy - 14, x + 32, y + dy);
          });
        }
      }
    } else if (design.texture === "stucco") {
      for (let k = 0; k < 500; k += 1) {
        ctx.fillStyle = k % 2 ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.14)";
        ctx.beginPath();
        ctx.arc(rand() * W, rand() * H, 1 + rand() * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.set(repeat, 1);
  texture.anisotropy = 4;
  return texture;
}

function Beads({
  items,
  metalness = 0,
  roughness = 0.62,
}: {
  items: Bead[];
  metalness?: number;
  roughness?: number;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 12, 10), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ metalness, roughness }),
    [metalness, roughness],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    const colour = new THREE.Color();
    items.forEach((b, i) => {
      o.position.set(...b.p);
      o.rotation.set(0, b.ry ?? 0, b.rz ?? 0);
      o.scale.set(...b.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, colour.set(b.c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh
      key={items.length}
      ref={ref}
      args={[geometry, material, items.length]}
      frustumCulled={false}
    />
  );
}

function tierSizes(n: number): { r: number; h: number; y: number }[] {
  const base = n === 1 ? 1 : n === 2 ? 1.05 : 1.15;
  const step = [0, 0.34, 0.28, 0.21, 0.17][n - 1] ?? 0.17;
  const h = [1, 0.8, 0.68, 0.56, 0.48][n - 1] ?? 0.48;
  return Array.from({ length: n }, (_, i) => ({ r: base - i * step, h, y: i * h }));
}

function bloom(
  x: number,
  y: number,
  z: number,
  r: number,
  type: FlowerId,
  colour: string,
  seed: number,
): Bead[] {
  const rand = seeded(seed);
  const out: Bead[] = [];
  const spin = rand() * Math.PI;
  for (const side of [-1, 1]) {
    out.push({
      p: [x + side * r * 0.95, y - r * 0.1, z + r * 0.15],
      s: [r * 0.7, r * 0.12, r * 0.32],
      ry: side * 0.5,
      c: LEAF,
    });
  }
  const petals = (
    count: number,
    dist: number,
    lift: number,
    s: [number, number, number],
    c: string,
  ) => {
    for (let k = 0; k < count; k += 1) {
      const a = spin + (k / count) * Math.PI * 2;
      out.push({ p: [x + Math.sin(a) * dist, y + lift, z + Math.cos(a) * dist], s, ry: a, c });
    }
  };
  if (type === "rose") {
    petals(6, r * 0.5, 0, [r * 0.5, r * 0.42, r * 0.3], colour);
    petals(4, r * 0.24, r * 0.22, [r * 0.36, r * 0.36, r * 0.22], shade(colour, 0.88));
    out.push({ p: [x, y + r * 0.42, z], s: [r * 0.2, r * 0.2, r * 0.2], c: shade(colour, 0.7) });
  } else if (type === "peony") {
    petals(9, r * 0.6, 0, [r * 0.46, r * 0.3, r * 0.36], colour);
    petals(6, r * 0.32, r * 0.2, [r * 0.4, r * 0.3, r * 0.3], shade(colour, 1.12));
    out.push({ p: [x, y + r * 0.42, z], s: [r * 0.2, r * 0.14, r * 0.2], c: "#ecd9a0" });
  } else if (type === "anemone") {
    petals(6, r * 0.5, 0, [r * 0.4, r * 0.1, r * 0.5], colour);
    out.push({ p: [x, y + r * 0.12, z], s: [r * 0.26, r * 0.16, r * 0.26], c: "#241318" });
  } else {
    for (let m = 0; m < 3; m += 1) {
      const a = spin + (m / 3) * Math.PI * 2;
      const mx = x + Math.sin(a) * r * 0.55;
      const mz = z + Math.cos(a) * r * 0.55;
      for (let k = 0; k < 5; k += 1) {
        const b = (k / 5) * Math.PI * 2;
        out.push({
          p: [mx + Math.sin(b) * r * 0.2, y, mz + Math.cos(b) * r * 0.2],
          s: [r * 0.17, r * 0.08, r * 0.17],
          c: colour,
        });
      }
      out.push({ p: [mx, y + r * 0.07, mz], s: [r * 0.1, r * 0.08, r * 0.1], c: "#ecd9a0" });
    }
  }
  return out;
}

/** Everything that sits on the cake as small rounded forms: piping, pearls, flowers, flecks and toppings. */
export function decorate(design: CakeDesign): { soft: Bead[]; gold: Bead[] } {
  const soft: Bead[] = [];
  const gold: Bead[] = [];
  const { shape, piping, accent } = design;
  const tiers = tierSizes(design.tiers);
  const has = (id: CakeDesign["decorations"][number]) => design.decorations.includes(id);
  const face = (e: Edge) => Math.atan2(e.nx, e.nz);
  const on = (e: Edge, y: number, out: number): [number, number, number] => [
    e.x + e.nx * out,
    y,
    e.z + e.nz * out,
  ];

  tiers.forEach((tier, i) => {
    const pts = outline(shape, tier.r);
    const y0 = tier.y;
    const y1 = tier.y + tier.h;
    const row = (spacing: number, phase = 0.5) => ring(pts, countFor(pts, spacing), phase);
    const shells = () =>
      row(0.13).forEach((e) =>
        soft.push({ p: on(e, y0 + 0.045, 0.03), s: [0.065, 0.05, 0.065], c: accent }),
      );
    const swags = (sag: number, size: number, drop: number) => {
      const n = countFor(pts, 0.44);
      ring(pts, n * 8, 0).forEach((e, k) => {
        const t = (k % 8) / 8;
        soft.push({
          p: on(e, y1 - 0.04 - drop - sag * 4 * t * (1 - t), size * 0.6),
          s: [size, size, size],
          c: accent,
        });
      });
      return n;
    };

    if (piping === "shell") shells();
    if (piping === "pearls")
      row(0.1).forEach((e) =>
        soft.push({ p: on(e, y0 + 0.045, 0.02), s: [0.047, 0.047, 0.047], c: accent }),
      );
    if (piping === "beaded") {
      for (const y of [y0 + 0.027, y1 - 0.012]) {
        row(0.058).forEach((e) =>
          soft.push({ p: on(e, y, 0.012), s: [0.026, 0.026, 0.026], c: accent }),
        );
      }
    }
    if (piping === "dots") {
      [0.28, 0.52, 0.76].forEach((v, k) =>
        row(0.24, k % 2 ? 0.5 : 0).forEach((e) =>
          soft.push({ p: on(e, y0 + tier.h * v, 0.004), s: [0.024, 0.024, 0.024], c: accent }),
        ),
      );
    }
    if (piping === "rope") {
      row(0.075).forEach((e) =>
        soft.push({
          p: on(e, y0 + 0.04, 0.03),
          s: [0.07, 0.034, 0.04],
          ry: face(e),
          rz: 0.6,
          c: accent,
        }),
      );
    }
    if (piping === "ruffle") {
      [0.05, 0.125].forEach((dy, k) =>
        row(0.14, k ? 0.5 : 0).forEach((e) =>
          soft.push({ p: on(e, y0 + dy, 0.03), s: [0.085, 0.06, 0.035], ry: face(e), c: accent }),
        ),
      );
    }
    if (piping === "rosettes") {
      row(0.2).forEach((e) => {
        soft.push({ p: on(e, y1 + 0.03, -0.09), s: [0.082, 0.05, 0.082], c: accent });
        soft.push({ p: on(e, y1 + 0.07, -0.09), s: [0.034, 0.03, 0.034], c: shade(accent, 0.93) });
      });
    }
    if (piping === "scallop") swags(0.2, 0.03, 0);
    if (piping === "lambeth") {
      const n = swags(0.16, 0.034, 0);
      swags(0.22, 0.02, 0.05);
      ring(pts, n, 0).forEach((e) =>
        soft.push({ p: on(e, y1 - 0.04, 0.03), s: [0.05, 0.05, 0.05], c: accent }),
      );
      shells();
    }

    if ((design.ribbon === "bow" && i === 0) || design.ribbon === "bows") {
      const f = toward(pts, 0);
      const y = y0 + 0.13;
      for (const side of [-1, 1]) {
        soft.push({
          p: [f.x + side * 0.11, y, f.z + 0.045],
          s: [0.11, 0.07, 0.035],
          rz: side * 0.25,
          c: accent,
        });
        soft.push({
          p: [f.x + side * 0.05, y - 0.1, f.z + 0.04],
          s: [0.035, 0.1, 0.018],
          rz: side * 0.3,
          c: accent,
        });
      }
      soft.push({ p: [f.x, y, f.z + 0.06], s: [0.045, 0.05, 0.04], c: shade(accent, 0.9) });
    }

    const rand = seeded(i * 97 + design.tiers * 13 + 5);
    const spot = () => {
      const edges = ring(pts, 60);
      const e = edges[Math.floor(rand() * edges.length)] ?? { x: 0, z: 0, nx: 0, nz: 1 };
      return { e, y: y0 + 0.14 + rand() * Math.max(0.05, tier.h - 0.3) };
    };
    if (has("gold-leaf")) {
      for (let k = 0; k < 10; k += 1) {
        const { e, y } = spot();
        gold.push({
          p: on(e, y, 0.004),
          s: [0.03 + rand() * 0.05, 0.02 + rand() * 0.04, 0.005],
          ry: face(e),
          rz: rand() * 3,
          c: k % 2 ? GOLD : "#ecd9a0",
        });
      }
    }
    if (has("sugar-pearls")) {
      for (let k = 0; k < 14; k += 1) {
        const { e, y } = spot();
        soft.push({ p: on(e, y, 0.012), s: [0.022, 0.022, 0.022], c: "#fbf6ea" });
      }
    }
  });

  const top = tiers[tiers.length - 1];
  const bottom = tiers[0];
  if (!top || !bottom) return { soft, gold };
  const topPts = outline(shape, top.r);
  const yTop = top.y + top.h;

  if (has("drip")) {
    const rand = seeded(41 + design.tiers);
    ring(topPts, countFor(topPts, 0.15), 0.5).forEach((e) => {
      const len = 0.04 + rand() * Math.min(0.2, top.h * 0.3);
      soft.push({ p: on(e, yTop - len, 0.012), s: [0.036, len, 0.03], ry: face(e), c: DRIP });
    });
  }
  if (has("macarons")) {
    [-1, 0, 1].forEach((k) => {
      const c = k === 0 ? design.bloom : accent;
      const x = k * top.r * 0.36;
      const z = top.r * 0.12;
      soft.push({ p: [x, yTop + 0.035, z], s: [0.09, 0.035, 0.09], c });
      soft.push({ p: [x, yTop + 0.062, z], s: [0.082, 0.02, 0.082], c: "#fbf2e4" });
      soft.push({ p: [x, yTop + 0.09, z], s: [0.09, 0.035, 0.09], c });
    });
  }
  if (has("berries")) {
    const rand = seeded(73);
    const hues = ["#a3213f", "#7c1531", "#2f2a4d", "#c0375a", "#3b1d3a"];
    for (let k = 0; k < 11; k += 1) {
      const a = rand() * Math.PI * 2;
      const d = rand() * top.r * 0.42;
      const s = 0.05 + rand() * 0.025;
      soft.push({
        p: [Math.sin(a) * d, yTop + s * 0.8, Math.cos(a) * d - top.r * 0.1],
        s: [s, s, s],
        c: hues[k % hues.length] ?? "#a3213f",
      });
    }
  }

  if (design.flowers !== "none") {
    const add = (x: number, y: number, z: number, r: number, seed: number) =>
      soft.push(...bloom(x, y, z, r, design.flowers, design.bloom, seed));
    if (design.placement === "crown") {
      add(-top.r * 0.3, yTop + 0.06, top.r * 0.1, 0.17, 1);
      add(top.r * 0.3, yTop + 0.06, top.r * 0.05, 0.15, 2);
      add(0, yTop + 0.1, top.r * 0.25, 0.2, 3);
    } else if (design.placement === "base") {
      const pts = outline(shape, bottom.r);
      [-1.15, -0.7, 0.7, 1.15].forEach((a, k) => {
        const e = toward(pts, a);
        add(e.x + e.nx * 0.14, 0.08, e.z + e.nz * 0.14, k % 2 ? 0.14 : 0.17, 10 + k);
      });
    } else {
      [...tiers].reverse().forEach((tier, j) => {
        const pts = outline(shape, tier.r);
        const e = toward(pts, 0.75 - j * (1.3 / Math.max(1, tiers.length - 1)));
        const y = tier.y + tier.h + 0.05;
        add(e.x - e.nx * 0.08, y, e.z - e.nz * 0.08, j % 2 ? 0.15 : 0.18, 20 + j);
        add(e.x - e.nx * 0.02 + e.nz * 0.2, y - 0.02, e.z - e.nz * 0.02 - e.nx * 0.2, 0.1, 30 + j);
      });
      const e = toward(outline(shape, bottom.r), -0.9);
      add(e.x + e.nx * 0.13, 0.08, e.z + e.nz * 0.13, 0.16, 40);
    }
  }
  return { soft, gold };
}

function Tier({
  design,
  index,
  r,
  h,
  y,
  isTop,
}: {
  design: CakeDesign;
  index: number;
  r: number;
  h: number;
  y: number;
  isTop: boolean;
}) {
  const { shape, frosting, ribbon } = design;
  const smooth = !isFlat(shape);
  const made = useMemo(() => {
    const pts = outline(shape, r);
    const repeat = Math.max(1, Math.round(segments(pts).total / (h * 2)));
    return {
      wall: wallGeometry(pts, y, y + h, smooth),
      cap: capGeometry(pts),
      band: wallGeometry(pts, y + 0.07, y + 0.19, smooth, 0.012),
      drip: wallGeometry(pts, y + h - 0.05, y + h + 0.006, smooth, 0.008),
      texture: frostingTexture(design, index, repeat),
    };
  }, [design, index, shape, r, h, y, smooth]);
  useEffect(
    () => () => {
      made.wall.dispose();
      made.cap.dispose();
      made.band.dispose();
      made.drip.dispose();
      made.texture.dispose();
    },
    [made],
  );
  const finish = useMemo(
    () => ({
      roughness: frosting === "ganache" ? 0.16 : frosting === "fondant" ? 0.5 : 0.88,
      clearcoat: frosting === "ganache" ? 1 : frosting === "fondant" ? 0.25 : 0,
      clearcoatRoughness: 0.15,
      side: THREE.DoubleSide,
    }),
    [frosting],
  );
  const materials = useMemo(() => {
    const wall = new THREE.MeshPhysicalMaterial({ map: made.texture, ...finish });
    const cap = new THREE.MeshPhysicalMaterial({ color: design.color, ...finish });
    const band = new THREE.MeshStandardMaterial({
      color: design.accent,
      roughness: ribbon === "velvet" ? 1 : 0.32,
      side: THREE.DoubleSide,
    });
    const drip = new THREE.MeshPhysicalMaterial({
      color: DRIP,
      roughness: 0.2,
      clearcoat: 1,
      side: THREE.DoubleSide,
    });
    return { wall, cap, band, drip };
  }, [made.texture, finish, design.color, design.accent, ribbon]);
  useEffect(
    () => () => {
      materials.wall.dispose();
      materials.cap.dispose();
      materials.band.dispose();
      materials.drip.dispose();
    },
    [materials],
  );
  const dripping = isTop && design.decorations.includes("drip");
  return (
    <group>
      <mesh geometry={made.wall} material={materials.wall} />
      <mesh
        geometry={made.cap}
        material={materials.cap}
        rotation-x={-Math.PI / 2}
        position-y={y + h}
      />
      {ribbon !== "none" && <mesh geometry={made.band} material={materials.band} />}
      {dripping && (
        <>
          <mesh geometry={made.drip} material={materials.drip} />
          <mesh
            geometry={made.cap}
            material={materials.drip}
            rotation-x={-Math.PI / 2}
            position-y={y + h + 0.006}
          />
        </>
      )}
    </group>
  );
}

export interface Cake3DHandle {
  zoom: (factor: number) => void;
  /** Turns smoothly to an angle in degrees; 0 faces the front. */
  turn: (degrees: number) => void;
  reset: () => void;
}

function Ready({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    onReady();
  });
  return null;
}

type Motion = { azimuth: number | null; distance: number | null };

/** Eases programmatic turns and zooms so buttons never snap the camera. */
function SmoothRig({
  controls,
  motion,
}: {
  controls: RefObject<ComponentRef<typeof OrbitControls> | null>;
  motion: MutableRefObject<Motion>;
}) {
  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const dt = Math.min(delta, 0.05);
    const ease = 1 - Math.exp(-10 * dt);
    let moved = false;
    if (motion.current.azimuth !== null) {
      const current = c.getAzimuthalAngle();
      const next = THREE.MathUtils.lerp(current, motion.current.azimuth, ease);
      c.setAzimuthalAngle(next);
      moved = true;
      if (Math.abs(next - motion.current.azimuth) < 0.01) {
        c.setAzimuthalAngle(motion.current.azimuth);
        motion.current.azimuth = null;
      }
    }
    if (motion.current.distance !== null) {
      const offset = c.object.position.clone().sub(c.target);
      const next = THREE.MathUtils.lerp(offset.length(), motion.current.distance, ease);
      c.object.position.copy(c.target).add(offset.setLength(next));
      moved = true;
      if (Math.abs(next - motion.current.distance) < 0.002) motion.current.distance = null;
    }
    if (moved) c.update();
  });
  return null;
}

/** Pulls the camera back far enough for the cake and stand to fit a narrow phone canvas. */
function fittedDistance(height: number, plate: number, aspect: number) {
  const vFov = (35 * Math.PI) / 180;
  const safeAspect = Math.max(aspect, 0.35);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);
  const distW = (plate + 0.28) / Math.tan(hFov / 2);
  const distH = (height / 2 + 0.9) / Math.tan(vFov / 2);
  return Math.max(3.6 + height * 0.85, distW, distH) * 1.1;
}

function FitCamera({
  height,
  plate,
  targetY,
  controls,
  fitted,
}: {
  height: number;
  plate: number;
  targetY: number;
  controls: RefObject<ComponentRef<typeof OrbitControls> | null>;
  fitted: MutableRefObject<number>;
}) {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const next = fittedDistance(height, plate, size.width / Math.max(size.height, 1));
    fitted.current = next;
    const c = controls.current;
    if (c) {
      const offset = c.object.position.clone().sub(c.target);
      c.object.position.copy(c.target).add(offset.setLength(next));
      c.maxDistance = next * 1.35;
      c.update();
      return;
    }
    camera.position.set(0, targetY + 0.9, next);
  }, [camera, controls, fitted, height, plate, size.height, size.width, targetY]);
  return null;
}

function Stand({ plate }: { plate: number }) {
  const geos = useMemo(
    () => ({
      top: new THREE.CylinderGeometry(plate, plate * 0.96, 0.06, 48),
      stem: new THREE.CylinderGeometry(0.13, 0.24, 0.5, 24),
      foot: new THREE.CylinderGeometry(0.5, 0.56, 0.05, 32),
    }),
    [plate],
  );
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: GOLD, metalness: 0.85, roughness: 0.3 }),
    [],
  );
  useEffect(
    () => () => {
      geos.top.dispose();
      geos.stem.dispose();
      geos.foot.dispose();
      material.dispose();
    },
    [geos, material],
  );
  return (
    <group>
      <mesh geometry={geos.top} material={material} position-y={-0.03} />
      <mesh geometry={geos.stem} material={material} position-y={-0.3} />
      <mesh geometry={geos.foot} material={material} position-y={-0.575} />
    </group>
  );
}

const Cake3D = forwardRef<
  Cake3DHandle,
  { design: CakeDesign; onAngle?: (degrees: number) => void; onReady?: () => void }
>(function Cake3D({ design, onAngle, onReady }, ref) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const motion = useRef<Motion>({ azimuth: null, distance: null });
  const fitted = useRef(3.6);
  const tiers = useMemo(() => tierSizes(design.tiers), [design.tiers]);
  const beads = useMemo(() => decorate(design), [design]);
  const height = (tiers[0]?.h ?? 1) * tiers.length;
  const plate = useMemo(
    () =>
      Math.max(...outline(design.shape, tiers[0]?.r ?? 1).map(([x, z]) => Math.hypot(x, z))) + 0.2,
    [design.shape, tiers],
  );
  const targetY = height / 2 - 0.15;
  const distance = fittedDistance(height, plate, 1);
  fitted.current = distance;
  const camera = useMemo(
    () => ({
      position: [0, targetY + 0.9, distance] as [number, number, number],
      fov: 35,
      near: 0.1,
      far: 50,
    }),
    [targetY, distance],
  );

  useImperativeHandle(ref, () => ({
    zoom: (factor) => {
      const c = controls.current;
      if (!c) return;
      const current = motion.current.distance ?? c.object.position.clone().sub(c.target).length();
      motion.current.distance = Math.min(c.maxDistance, Math.max(c.minDistance, current * factor));
    },
    turn: (degrees) => {
      motion.current.azimuth = (degrees * Math.PI) / 180;
    },
    reset: () => {
      motion.current.azimuth = 0;
      motion.current.distance = fitted.current;
    },
  }));

  return (
    <div
      ref={wrap}
      className="size-full touch-none overflow-hidden"
      style={{ touchAction: "none" }}
    >
      <Canvas
        frameloop="always"
        dpr={[1, 2]}
        camera={camera}
        gl={{ antialias: true, powerPreference: "high-performance", alpha: true }}
        resize={{ scroll: false, debounce: { scroll: 50, resize: 0 } }}
        style={{ width: "100%", height: "100%", touchAction: "none", display: "block" }}
        onCreated={({ gl }) => {
          gl.domElement.style.touchAction = "none";
        }}
        aria-label="Your cake in three dimensions. Drag to turn it, pinch to zoom."
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 5, 4]} intensity={1.7} />
        <directionalLight position={[-4, 2, 2]} intensity={0.5} />
        <Environment>
          <Lightformer
            intensity={2}
            position={[0, 5, 2]}
            scale={[10, 10, 1]}
            rotation-x={Math.PI / 2}
          />
          <Lightformer
            intensity={1.2}
            color="#fff1dc"
            position={[-5, 1, 1]}
            rotation-y={Math.PI / 2}
            scale={[12, 3, 1]}
          />
          <Lightformer
            intensity={1}
            color="#f6e3c8"
            position={[5, 1, 1]}
            rotation-y={-Math.PI / 2}
            scale={[12, 3, 1]}
          />
        </Environment>

        {tiers.map((t, i) => (
          <Tier
            key={i}
            design={design}
            index={i}
            r={t.r}
            h={t.h}
            y={t.y}
            isTop={i === tiers.length - 1}
          />
        ))}
        <Beads items={beads.soft} />
        <Beads items={beads.gold} metalness={0.9} roughness={0.3} />

        <Stand plate={plate} />
        <FitCamera
          height={height}
          plate={plate}
          targetY={targetY}
          controls={controls}
          fitted={fitted}
        />

        <OrbitControls
          ref={controls}
          makeDefault
          target={[0, targetY, 0]}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          rotateSpeed={0.65}
          zoomSpeed={0.75}
          minAzimuthAngle={-HALF_TURN}
          maxAzimuthAngle={HALF_TURN}
          minPolarAngle={0.85}
          maxPolarAngle={1.62}
          minDistance={1.3}
          maxDistance={distance * 1.35}
          onStart={() => {
            motion.current.azimuth = null;
            motion.current.distance = null;
          }}
          onChange={() => {
            const c = controls.current;
            if (c && onAngle) onAngle(Math.round((c.getAzimuthalAngle() * 180) / Math.PI));
          }}
        />
        <SmoothRig controls={controls} motion={motion} />
        <Ready
          onReady={() => {
            wrap.current?.setAttribute("data-scene-ready", "");
            onReady?.();
          }}
        />
      </Canvas>
    </div>
  );
});

export default Cake3D;

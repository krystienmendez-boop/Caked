import { describe, expect, it } from "vitest";

import {
  DECORATIONS,
  DEFAULT_DESIGN,
  PIPINGS,
  RIBBONS,
  SHAPES,
  normalizeDesign,
  withTiers,
} from "@/lib/cake";
import {
  MAX_PHOTOS,
  acceptPhotos,
  applyBrief,
  colourWord,
  growRegion,
  maskBounds,
  moveElement,
  writeSummary,
  type LabElement,
} from "@/lib/lab";
import { elementNotes } from "@/lib/notes";

describe("Inspiration Lab photo limit", () => {
  it("allows up to five reference photos", () => {
    expect(MAX_PHOTOS).toBe(5);
    expect(acceptPhotos(0, 5)).toEqual({ accepted: 5, rejected: 0 });
  });

  it("turns away photos beyond the fifth", () => {
    expect(acceptPhotos(3, 4)).toEqual({ accepted: 2, rejected: 2 });
    expect(acceptPhotos(5, 1)).toEqual({ accepted: 0, rejected: 1 });
  });
});

describe("Design Studio options", () => {
  it("keeps one flavour per tier when tiers are added or removed", () => {
    const two = withTiers({ ...DEFAULT_DESIGN, flavors: ["chocolate", "lemon", "vanilla"] }, 2);
    expect(two.flavors).toEqual(["chocolate", "lemon"]);
    expect(withTiers(two, 4).flavors).toEqual(["chocolate", "lemon", "lemon", "lemon"]);
  });

  it("offers Rectangle instead of Hexagon", () => {
    const shapes = SHAPES.map((s) => s.label);
    expect(shapes).toContain("Rectangle");
    expect(shapes).not.toContain("Hexagon");
  });

  it("combines piping and borders in one list and keeps ribbons separate", () => {
    expect(PIPINGS.map((p) => p.label)).toEqual(
      expect.arrayContaining([
        "Shell Border",
        "Pearl Border",
        "Rope Border",
        "Ruffles",
        "Rosettes",
        "Lambeth Swags",
        "Scalloped Edges",
        "Beaded Border",
      ]),
    );
    expect(RIBBONS.map((r) => r.label)).toEqual([
      "None",
      "Satin Band",
      "Velvet Band",
      "Satin Bow",
      "Multiple Bows",
    ]);
  });

  it("no longer offers the Gilded Hoop, and drops it from older saved designs", () => {
    expect(DECORATIONS.map((d) => d.label)).not.toContain("Gilded Hoop");
    const old = normalizeDesign({
      ...DEFAULT_DESIGN,
      shape: "hexagon",
      decorations: ["topper", "drip"],
    });
    expect(old.decorations).toEqual(["drip"]);
    expect(old.shape).toBe("round");
  });
});

const el = (
  id: string,
  photoId: string,
  category: LabElement["category"],
  note = "",
): LabElement => ({
  id,
  photoId,
  category,
  src: "",
  note,
});

describe("Inspiration Lab selection", () => {
  // A 4×3 picture: a dark 2×2 decoration in the top-left corner on a light background.
  const picture = (() => {
    const data = new Uint8ClampedArray(4 * 3 * 4).fill(240);
    for (const p of [0, 1, 4, 5]) data.set([90, 20, 40, 255], p * 4);
    return data;
  })();

  it("a tap selects the tapped decoration and nothing around it", () => {
    const mask = growRegion(picture, 4, 3, 0, 0, 30);
    expect([...mask]).toEqual([1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    expect(maskBounds(mask, 4, 3)).toEqual({ x: 0, y: 0, w: 2, h: 2 });
  });

  it("a second tap adds to the selection", () => {
    const mask = growRegion(picture, 4, 3, 0, 0, 30);
    growRegion(picture, 4, 3, 3, 2, 30, mask);
    expect([...mask].every((v) => v === 1)).toBe(true);
  });

  it("rearranges elements within their own category", () => {
    const list = [el("a", "p1", "piping"), el("b", "p2", "flowers"), el("c", "p3", "piping")];
    expect(moveElement(list, "c", -1).map((e) => e.id)).toEqual(["c", "b", "a"]);
    expect(moveElement(list, "b", 1)).toBe(list);
  });
});

describe("Inspiration Lab design summary", () => {
  it("names each detail, the photograph it came from and the chosen colours", () => {
    const text = writeSummary({
      elements: [el("a", "p1", "piping", "overlapping swags"), el("b", "p3", "flowers")],
      picks: ["#5a1626", "#f6eedd"],
      tiers: 3,
      photoIds: ["p1", "p2", "p3"],
    });
    expect(text).toContain("three-tier");
    expect(text).toContain("Piping & borders: as in Reference I (overlapping swags).");
    expect(text).toContain("Flowers: as in Reference III.");
    expect(text).toContain("Colours: burgundy #5a1626, ivory #f6eedd.");
  });

  it("describes colours in plain words", () => {
    expect(colourWord("#ffffff")).toBe("white");
    expect(colourWord("#5a1626")).toBe("burgundy");
  });
});

describe("Baker's Notes", () => {
  it("always covers the five headings and flags fabric ribbon as non-edible", () => {
    const notes = elementNotes(["ribbons"], 4);
    expect(notes.map((n) => n.title)).toEqual([
      "Decorating techniques",
      "Construction considerations",
      "Potentially fragile decorations",
      "Edible versus non-edible",
      "Specialist techniques",
    ]);
    expect(notes[3]?.text).toContain("not edible");
    expect(notes[1]?.text).toContain("central rod");
  });
});

describe("Sending a brief to the Design Studio", () => {
  it("carries the kept colours and tier count into the design and leaves the rest alone", () => {
    const design = applyBrief(DEFAULT_DESIGN, {
      picks: ["#112233", "#445566", "#778899"],
      tiers: 2,
    });
    expect(design).toMatchObject({
      tiers: 2,
      color: "#112233",
      accent: "#445566",
      bloom: "#778899",
      piping: DEFAULT_DESIGN.piping,
    });
    expect(design.flavors).toHaveLength(2);
  });

  it("does not overwrite Studio edits when the brief is sent again unchanged", () => {
    const sent = { picks: ["#112233"], tiers: 2 };
    const edited = {
      ...applyBrief(DEFAULT_DESIGN, sent),
      color: "#abcdef",
      tiers: 4,
      flavors: DEFAULT_DESIGN.flavors.concat("lemon"),
    };
    expect(applyBrief(edited, sent, sent)).toEqual(edited);
    expect(applyBrief(edited, { picks: ["#112233"], tiers: 3 }, sent)).toMatchObject({
      tiers: 3,
      color: "#abcdef",
    });
  });
});

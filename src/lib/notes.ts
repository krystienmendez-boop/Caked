// Baker's Notes: general decorating guidance chosen by rule from the kinds of detail in a concept.
// Not AI, and not a confirmation that a design can be built: that is the baker's judgement.
import type { ElementCategoryId } from "./lab";

export interface BakerNote {
  title: string;
  text: string;
}

export function elementNotes(categories: ElementCategoryId[], tiers: number): BakerNote[] {
  const has = (id: ElementCategoryId) => categories.includes(id);
  const join = (parts: string[]) => parts.join(" ");

  const techniques: string[] = [];
  if (has("piping"))
    techniques.push(
      "Piped borders are worked on a chilled, set coat with a stiff buttercream or royal icing; mark the divisions before piping so the pattern meets evenly.",
    );
  if (has("textures"))
    techniques.push(
      "Surface textures are made in the final coat with a comb, scraper or palette knife, in one continuous turn of the turntable.",
    );
  if (has("flowers"))
    techniques.push(
      "Flowers may be fresh, piped in buttercream or made in sugar paste. Tell your baker which you mean: each looks and costs differently.",
    );
  if (has("finishes"))
    techniques.push(
      "Finishes such as gold leaf, lustre or a drip go on last, onto a cold, dry surface.",
    );
  if (!techniques.length)
    techniques.push(
      "Add details to your library and the techniques they call for will be listed here.",
    );

  const construction =
    tiers === 1
      ? "A single tier needs no internal support. Set it on a board the same size as the cake so it can be lifted cleanly."
      : tiers <= 3
        ? "Each tier sits on its own board, with dowels cut level inside every tier that carries another. Stack once the coats are fully chilled."
        : "At this height, add a central rod through all tiers as well as dowels in each one. Consider transporting the tiers separately and assembling at the venue.";

  const fragile: string[] = [];
  if (has("flowers"))
    fragile.push(
      "Sugar flowers and fresh petals bruise and break easily; they travel separately and are placed at the venue.",
    );
  if (has("piping"))
    fragile.push(
      "Over-piped swags and fine stringwork can crack if the cake flexes: use a rigid board and keep the cake cool.",
    );
  if (has("toppers"))
    fragile.push("Tall toppers need a support set into the top tier and are fitted on arrival.");
  if (has("ribbons"))
    fragile.push("Bows crush under wrapping and mark with grease; attach them last.");
  if (has("pearls"))
    fragile.push("Pearls and small embellishments can drop as buttercream softens in a warm room.");
  if (!fragile.length) fragile.push("Nothing in your library is unusually fragile.");

  const edible: string[] = [];
  if (has("ribbons"))
    edible.push(
      "Fabric ribbon and bows are not edible: back them with baking paper and remove them before cutting. Sugar-paste versions are edible.",
    );
  if (has("flowers"))
    edible.push(
      "Fresh flowers are decoration only, must be food-safe, and need their stems sealed or set in picks. Wired sugar flowers are removed before serving.",
    );
  if (has("pearls"))
    edible.push(
      "Sugar pearls are edible; some metallic dragées are sold for decoration only, so ask which your baker uses.",
    );
  if (has("finishes"))
    edible.push(
      "Use edible-grade gold and silver leaf only. Some lustre dusts are labelled non-toxic rather than edible.",
    );
  if (has("toppers"))
    edible.push(
      "Toppers in card, acrylic or wire are not edible and are lifted off before cutting.",
    );
  if (!edible.length) edible.push("Everything in your library can be made fully edible.");

  const specialist: string[] = [];
  if (has("piping"))
    specialist.push(
      "Vintage over-piping (Lambeth work) and stringwork are specialist skills and take many hours. Ask to see a baker's previous examples.",
    );
  if (has("flowers"))
    specialist.push("Lifelike sugar flowers are made days ahead by a sugar florist.");
  if (has("shapes"))
    specialist.push(
      "Hearts and other shaped tiers are baked in special tins or carved, and need a firm undercoat for clean edges.",
    );
  if (has("textures"))
    specialist.push(
      "Some finishes, such as mirror glaze or sharp-edged fondant, depend on the baker's own practised method.",
    );
  if (!specialist.length) specialist.push("No specialist technique is called for so far.");

  return [
    { title: "Decorating techniques", text: join(techniques) },
    { title: "Construction considerations", text: construction },
    { title: "Potentially fragile decorations", text: join(fragile) },
    { title: "Edible versus non-edible", text: join(edible) },
    { title: "Specialist techniques", text: join(specialist) },
  ];
}

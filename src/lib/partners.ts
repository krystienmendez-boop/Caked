/** Monthly bakery partner plans. Prices end in 5; billing is not connected yet. */
export const PARTNER_PLANS = [
  {
    id: "home",
    name: "Home Baker",
    price: 35,
    audience: "Cottage and home-based cake artists",
    popular: false,
    perks: [
      "Local map pin",
      "Verified badge",
      "Receive customer 3D cake briefs and inspiration boards",
    ],
  },
  {
    id: "custom",
    name: "Custom Bakery",
    price: 55,
    audience: "Storefront and boutique custom bakeries",
    popular: true,
    perks: [
      "Full portfolio showcase",
      "Priority local search placement",
      "Unlimited customer 3D cake briefs",
      "Direct quote requests",
    ],
  },
  {
    id: "featured",
    name: "Featured Partner",
    price: 75,
    audience: "Bakeries ready to lead local search",
    popular: false,
    perks: [
      "Top-of-search Featured placement",
      "Homepage spotlight eligibility",
      "Priority client matching",
      "Dedicated partner badge",
    ],
  },
] as const;

export type PartnerTierId = (typeof PARTNER_PLANS)[number]["id"];

export const isPartnerTier = (v: unknown): v is PartnerTierId =>
  PARTNER_PLANS.some((plan) => plan.id === v);

export const planById = (id: PartnerTierId) => PARTNER_PLANS.find((plan) => plan.id === id)!;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PartnerApplicationInput {
  bakeryName: string;
  presence: string;
  cityState: string;
  email: string;
  tier: string;
}

export function validatePartnerApplication(
  input: PartnerApplicationInput,
):
  | { ok: true; value: Omit<PartnerApplicationInput, "tier"> & { tier: PartnerTierId } }
  | { ok: false; error: string } {
  const bakeryName = input.bakeryName.trim();
  const presence = input.presence.trim();
  const cityState = input.cityState.trim();
  const email = input.email.trim();
  if (!bakeryName) return { ok: false, error: "Please enter the bakery name." };
  if (bakeryName.length > 80)
    return { ok: false, error: "Bakery name must be 80 characters or fewer." };
  if (!presence) return { ok: false, error: "Please add an Instagram handle or website." };
  if (presence.length > 120)
    return { ok: false, error: "Instagram or website must be 120 characters or fewer." };
  if (!cityState) return { ok: false, error: "Please enter the city and state." };
  if (cityState.length > 80)
    return { ok: false, error: "City and state must be 80 characters or fewer." };
  if (!EMAIL.test(email) || email.length > 120)
    return { ok: false, error: "Please enter a valid email address." };
  if (!isPartnerTier(input.tier)) return { ok: false, error: "Please choose a partner plan." };
  return { ok: true, value: { bakeryName, presence, cityState, email, tier: input.tier } };
}

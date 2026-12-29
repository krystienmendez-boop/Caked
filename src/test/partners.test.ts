import { describe, expect, it } from "vitest";

import { PARTNER_PLANS, validatePartnerApplication } from "@/lib/partners";

describe("Bakery partner plans", () => {
  it("offers monthly prices that end in 5", () => {
    expect(PARTNER_PLANS.map((plan) => plan.price)).toEqual([35, 55, 75]);
    expect(PARTNER_PLANS.every((plan) => plan.price % 10 === 5)).toBe(true);
    expect(PARTNER_PLANS.find((plan) => plan.popular)?.id).toBe("custom");
  });

  it("accepts a complete partner application and rejects a missing email", () => {
    expect(
      validatePartnerApplication({
        bakeryName: "Ivory Oven",
        presence: "@ivoryoven",
        cityState: "Austin, TX",
        email: "hello@ivoryoven.example",
        tier: "custom",
      }),
    ).toMatchObject({ ok: true, value: { tier: "custom" } });
    expect(
      validatePartnerApplication({
        bakeryName: "Ivory Oven",
        presence: "@ivoryoven",
        cityState: "Austin, TX",
        email: "not-an-email",
        tier: "custom",
      }).ok,
    ).toBe(false);
    expect(
      validatePartnerApplication({
        bakeryName: "A".repeat(81),
        presence: "@ivoryoven",
        cityState: "Austin, TX",
        email: "hello@ivoryoven.example",
        tier: "custom",
      }).ok,
    ).toBe(false);
  });
});

// Server-side bakery partner applications. Raw IP addresses are never stored.
import { randomUUID } from "node:crypto";

import { analyticsMeta, hashVisitor } from "./analytics";
import { sql } from "./db";
import { planById, validatePartnerApplication, type PartnerTierId } from "./partners";

export const APPLY_PATH = "/api/partner-applications";
const RATE_LIMIT = 5;

export interface StoredPartnerApplication {
  id: string;
  createdAt: string;
  bakeryName: string;
  presence: string;
  cityState: string;
  email: string;
  tier: PartnerTierId;
  planName: string;
  price: number;
}

export async function savePartnerApplication(input: {
  bakeryName: string;
  presence: string;
  cityState: string;
  email: string;
  tier: string;
  honeypot: string;
  ip: string;
}): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (input.honeypot.trim()) {
    return {
      ok: false,
      status: 400,
      error: "The application could not be sent. Please try again.",
    };
  }
  const checked = validatePartnerApplication(input);
  if (!checked.ok) return { ok: false, status: 400, error: checked.error };

  const salt = await analyticsMeta("stable-salt");
  const ipHash = hashVisitor(salt, "partner-apply", input.ip, "apply");
  const recent = await sql<{ n: string }>(
    `select count(*)::text as n from partner_applications
     where ip_hash = $1 and created_at > now() - interval '1 hour'`,
    [ipHash],
  );
  if (Number(recent[0]?.n ?? 0) >= RATE_LIMIT) {
    return {
      ok: false,
      status: 429,
      error: "Too many applications were sent just now. Please wait and try again.",
    };
  }

  await sql(
    `insert into partner_applications
      (id, bakery_name, presence, city_state, email, tier, ip_hash)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      randomUUID(),
      checked.value.bakeryName,
      checked.value.presence,
      checked.value.cityState,
      checked.value.email,
      checked.value.tier,
      ipHash,
    ],
  );
  return { ok: true };
}

export async function loadPartnerApplications(): Promise<StoredPartnerApplication[]> {
  const rows = await sql<{
    id: string;
    created_at: string | Date;
    bakery_name: string;
    presence: string;
    city_state: string;
    email: string;
    tier: PartnerTierId;
  }>(
    `select id, created_at, bakery_name, presence, city_state, email, tier
     from partner_applications
     order by created_at desc
     limit 200`,
  );
  return rows.map((row) => {
    const plan = planById(row.tier);
    return {
      id: row.id,
      createdAt: new Date(row.created_at).toISOString(),
      bakeryName: row.bakery_name,
      presence: row.presence,
      cityState: row.city_state,
      email: row.email,
      tier: row.tier,
      planName: plan.name,
      price: plan.price,
    };
  });
}

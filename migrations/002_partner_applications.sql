create table if not exists partner_applications (
  id text primary key,
  created_at timestamptz not null default now(),
  bakery_name text not null,
  presence text not null,
  city_state text not null,
  email text not null,
  tier text not null,
  ip_hash text not null
);

create index if not exists partner_applications_created_idx on partner_applications (created_at desc);
create index if not exists partner_applications_ip_idx on partner_applications (ip_hash, created_at desc);

create table if not exists analytics_meta (
  key text primary key,
  value text not null
);

create table if not exists analytics_hits (
  id bigserial primary key,
  viewed_at timestamptz not null default now(),
  day date not null,
  path text not null,
  referrer text not null,
  daily_visitor text not null,
  stable_visitor text not null
);

create index if not exists analytics_hits_day_idx on analytics_hits (day);
create index if not exists analytics_hits_path_idx on analytics_hits (path);
create index if not exists analytics_hits_referrer_idx on analytics_hits (referrer);

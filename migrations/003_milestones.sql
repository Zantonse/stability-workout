create table if not exists milestones (
  id text primary key,
  owner_key text not null,
  checkin_date text not null,
  balance_left integer not null default 0,
  balance_right integer not null default 0,
  pelvic_control integer not null,
  note text not null default '',
  photo_jpeg text,
  created_at timestamptz not null default now(),
  unique (owner_key, checkin_date)
);

create index if not exists milestones_owner_date_idx on milestones (owner_key, checkin_date);

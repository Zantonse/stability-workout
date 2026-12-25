alter table routines add column if not exists phase integer not null default 0;

alter table exercises add column if not exists tracks_load boolean not null default false;
alter table exercises add column if not exists load_value numeric(6, 2);
alter table exercises add column if not exists load_unit text not null default 'lb';
alter table exercises add column if not exists rep_max integer;

alter table session_items add column if not exists load_value numeric(6, 2);
alter table session_items add column if not exists load_unit text not null default '';

create table if not exists pt_visits (
  id text primary key,
  owner_key text not null,
  visit_date text not null,
  provider text not null default '',
  focus text not null default '',
  notes text not null default '',
  next_visit_date text,
  created_at timestamptz not null default now()
);

create table if not exists pt_homework (
  id text primary key,
  owner_key text not null,
  name text not null,
  sets integer not null default 2,
  reps integer not null default 8,
  hold_seconds integer not null default 0,
  cue text not null default '',
  archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists pt_homework_checks (
  owner_key text not null,
  homework_id text not null,
  check_date text not null,
  completed boolean not null default true,
  primary key (owner_key, homework_id, check_date)
);

create index if not exists pt_visits_owner_date_idx on pt_visits (owner_key, visit_date);
create index if not exists pt_homework_owner_idx on pt_homework (owner_key, sort_order);
create index if not exists pt_homework_checks_owner_date_idx on pt_homework_checks (owner_key, check_date);

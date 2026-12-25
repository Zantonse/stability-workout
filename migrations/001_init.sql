create table if not exists profiles (
  owner_key text primary key,
  display_name text not null default '',
  rest_seconds integer not null default 45,
  block_start text not null,
  created_at timestamptz not null default now()
);

create table if not exists routines (
  id text primary key,
  owner_key text not null,
  slug text not null,
  name text not null,
  description text not null default '',
  cadence text not null,
  weekly_target integer not null default 1,
  duration_min integer not null default 10,
  sort_order integer not null default 0,
  archived boolean not null default false,
  unique (owner_key, slug)
);

create table if not exists exercises (
  id text primary key,
  owner_key text not null,
  routine_id text not null,
  name text not null,
  cue text not null default '',
  sets integer not null default 2,
  reps integer not null default 8,
  hold_seconds integer not null default 0,
  unit text not null default 'reps',
  per_side boolean not null default false,
  sort_order integer not null default 0,
  archived boolean not null default false
);

create table if not exists sessions (
  id text primary key,
  owner_key text not null,
  routine_id text not null,
  session_date text not null,
  completed boolean not null default false,
  safety text,
  notes text not null default '',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (owner_key, routine_id, session_date)
);

create table if not exists session_items (
  id text primary key,
  session_id text not null,
  exercise_id text not null,
  exercise_name text not null,
  set_index integer not null,
  side text not null default '',
  target_reps integer not null,
  actual_reps integer,
  hold_seconds integer not null default 0,
  unit text not null,
  completed boolean not null default false
);

create table if not exists session_exercise_notes (
  session_id text not null,
  exercise_id text not null,
  notes text not null default '',
  primary key (session_id, exercise_id)
);

create table if not exists rest_days (
  owner_key text not null,
  rest_date text not null,
  notes text not null default '',
  primary key (owner_key, rest_date)
);

create table if not exists checkins (
  id text primary key,
  owner_key text not null,
  checkin_date text not null,
  low_back integer not null,
  neck_nerve integer not null,
  apt_awareness integer not null,
  notes text not null default '',
  unique (owner_key, checkin_date)
);

create index if not exists routines_owner_idx on routines (owner_key, sort_order);
create index if not exists exercises_routine_idx on exercises (routine_id, sort_order);
create index if not exists sessions_owner_date_idx on sessions (owner_key, session_date);
create index if not exists session_items_session_idx on session_items (session_id);
create index if not exists checkins_owner_date_idx on checkins (owner_key, checkin_date);

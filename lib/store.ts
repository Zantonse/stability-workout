import { randomUUID } from "node:crypto";
import { sql, withTransaction } from "./db";
import { DEFAULT_ROUTINES } from "./defaults";
import type {
  AppState,
  BackupPayload,
  Cadence,
  Checkin,
  Exercise,
  ExerciseUnit,
  Profile,
  RestDay,
  Routine,
  SafetyStatus,
  Session,
  SessionItem,
  Side,
  Viewer,
} from "./types";

type QueryFn = typeof sql;

type ProfileRow = {
  display_name: string;
  rest_seconds: number;
  block_start: string;
};

type RoutineRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cadence: Cadence;
  weekly_target: number;
  duration_min: number;
  sort_order: number;
  archived: boolean;
};

type ExerciseRow = {
  id: string;
  routine_id: string;
  name: string;
  cue: string;
  sets: number;
  reps: number;
  hold_seconds: number;
  unit: ExerciseUnit;
  per_side: boolean;
  sort_order: number;
  archived: boolean;
};

type SessionRow = {
  id: string;
  routine_id: string;
  session_date: string;
  completed: boolean;
  safety: SafetyStatus | null;
  notes: string;
  started_at: string | Date;
  completed_at: string | Date | null;
};

type ItemRow = {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name: string;
  set_index: number;
  side: Side;
  target_reps: number;
  actual_reps: number | null;
  hold_seconds: number;
  unit: ExerciseUnit;
  completed: boolean;
};

type NoteRow = {
  session_id: string;
  exercise_id: string;
  notes: string;
};

type RestRow = { rest_date: string; notes: string };
type CheckinRow = {
  id: string;
  checkin_date: string;
  low_back: number;
  neck_nerve: number;
  apt_awareness: number;
  notes: string;
};

function asIso(value: string | Date | null): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function mapExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    routineId: row.routine_id,
    name: row.name,
    cue: row.cue,
    sets: row.sets,
    reps: row.reps,
    holdSeconds: row.hold_seconds,
    unit: row.unit,
    perSide: row.per_side,
    sortOrder: row.sort_order,
    archived: row.archived,
  };
}

function mapItem(row: ItemRow): SessionItem {
  return {
    id: row.id,
    sessionId: row.session_id,
    exerciseId: row.exercise_id,
    exerciseName: row.exercise_name,
    setIndex: row.set_index,
    side: row.side,
    targetReps: row.target_reps,
    actualReps: row.actual_reps,
    holdSeconds: row.hold_seconds,
    unit: row.unit,
    completed: row.completed,
  };
}

export async function ensureSeeded(ownerKey: string, today: string, displayName: string) {
  const existing = await sql<{ owner_key: string }>(
    "select owner_key from profiles where owner_key = $1",
    [ownerKey],
  );
  if (existing.length > 0) return;

  await withTransaction(async (query) => {
    const again = await query<{ owner_key: string }>(
      "select owner_key from profiles where owner_key = $1",
      [ownerKey],
    );
    if (again.length > 0) return;

    await query(
      "insert into profiles (owner_key, display_name, rest_seconds, block_start) values ($1, $2, $3, $4)",
      [ownerKey, displayName, 45, today],
    );

    for (const [routineIndex, routine] of DEFAULT_ROUTINES.entries()) {
      const routineId = randomUUID();
      await query(
        `insert into routines
          (id, owner_key, slug, name, description, cadence, weekly_target, duration_min, sort_order)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          routineId,
          ownerKey,
          routine.slug,
          routine.name,
          routine.description,
          routine.cadence,
          routine.weeklyTarget,
          routine.durationMin,
          routineIndex,
        ],
      );
      for (const [exerciseIndex, exercise] of routine.exercises.entries()) {
        await query(
          `insert into exercises
            (id, owner_key, routine_id, name, cue, sets, reps, hold_seconds, unit, per_side, sort_order)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            randomUUID(),
            ownerKey,
            routineId,
            exercise.name,
            exercise.cue,
            exercise.sets,
            exercise.reps,
            exercise.holdSeconds,
            exercise.unit,
            exercise.perSide,
            exerciseIndex,
          ],
        );
      }
    }
  });
}

export async function loadState(
  ownerKey: string,
  today: string,
  viewer: Viewer,
): Promise<AppState> {
  await ensureSeeded(ownerKey, today, viewer.name);

  const [profileRows, routineRows, exerciseRows, sessionRows, itemRows, noteRows, restRows, checkinRows] =
    await Promise.all([
      sql<ProfileRow>(
        "select display_name, rest_seconds, block_start from profiles where owner_key = $1",
        [ownerKey],
      ),
      sql<RoutineRow>(
        `select id, slug, name, description, cadence, weekly_target, duration_min, sort_order, archived
         from routines where owner_key = $1 order by sort_order, name`,
        [ownerKey],
      ),
      sql<ExerciseRow>(
        `select id, routine_id, name, cue, sets, reps, hold_seconds, unit, per_side, sort_order, archived
         from exercises where owner_key = $1 order by sort_order, name`,
        [ownerKey],
      ),
      sql<SessionRow>(
        `select id, routine_id, session_date, completed, safety, notes, started_at, completed_at
         from sessions where owner_key = $1 order by session_date desc, started_at desc`,
        [ownerKey],
      ),
      sql<ItemRow>(
        `select i.id, i.session_id, i.exercise_id, i.exercise_name, i.set_index, i.side,
                i.target_reps, i.actual_reps, i.hold_seconds, i.unit, i.completed
         from session_items i
         join sessions s on s.id = i.session_id
         where s.owner_key = $1
         order by i.exercise_name, i.set_index, i.side`,
        [ownerKey],
      ),
      sql<NoteRow>(
        `select n.session_id, n.exercise_id, n.notes
         from session_exercise_notes n
         join sessions s on s.id = n.session_id
         where s.owner_key = $1`,
        [ownerKey],
      ),
      sql<RestRow>(
        "select rest_date, notes from rest_days where owner_key = $1 order by rest_date desc",
        [ownerKey],
      ),
      sql<CheckinRow>(
        `select id, checkin_date, low_back, neck_nerve, apt_awareness, notes
         from checkins where owner_key = $1 order by checkin_date desc`,
        [ownerKey],
      ),
    ]);

  const profileRow = profileRows[0];
  const profile: Profile = {
    displayName: profileRow?.display_name ?? viewer.name,
    restSeconds: profileRow?.rest_seconds ?? 45,
    blockStart: profileRow?.block_start ?? today,
  };

  const exercisesByRoutine = new Map<string, Exercise[]>();
  for (const row of exerciseRows) {
    const list = exercisesByRoutine.get(row.routine_id) ?? [];
    list.push(mapExercise(row));
    exercisesByRoutine.set(row.routine_id, list);
  }

  const routines: Routine[] = routineRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    cadence: row.cadence,
    weeklyTarget: row.weekly_target,
    durationMin: row.duration_min,
    sortOrder: row.sort_order,
    archived: row.archived,
    exercises: exercisesByRoutine.get(row.id) ?? [],
  }));

  const itemsBySession = new Map<string, SessionItem[]>();
  for (const row of itemRows) {
    const list = itemsBySession.get(row.session_id) ?? [];
    list.push(mapItem(row));
    itemsBySession.set(row.session_id, list);
  }

  const notesBySession = new Map<string, Record<string, string>>();
  for (const row of noteRows) {
    const current = notesBySession.get(row.session_id) ?? {};
    current[row.exercise_id] = row.notes;
    notesBySession.set(row.session_id, current);
  }

  const sessions: Session[] = sessionRows.map((row) => ({
    id: row.id,
    routineId: row.routine_id,
    date: row.session_date,
    completed: row.completed,
    safety: row.safety,
    notes: row.notes,
    startedAt: asIso(row.started_at) ?? "",
    completedAt: asIso(row.completed_at),
    items: itemsBySession.get(row.id) ?? [],
    exerciseNotes: notesBySession.get(row.id) ?? {},
  }));

  const restDays: RestDay[] = restRows.map((row) => ({
    date: row.rest_date,
    notes: row.notes,
  }));

  const checkins: Checkin[] = checkinRows.map((row) => ({
    id: row.id,
    date: row.checkin_date,
    lowBack: row.low_back,
    neckNerve: row.neck_nerve,
    aptAwareness: row.apt_awareness,
    notes: row.notes,
  }));

  return { viewer, today, profile, routines, sessions, restDays, checkins };
}

function sidesFor(exercise: Exercise): Side[] {
  return exercise.perSide ? ["left", "right"] : [""];
}

async function insertSessionItems(
  query: QueryFn,
  sessionId: string,
  exercises: Exercise[],
) {
  for (const exercise of exercises.filter((item) => !item.archived)) {
    const setCount = exercise.unit === "habit" ? 1 : Math.max(1, exercise.sets);
    for (let setIndex = 0; setIndex < setCount; setIndex += 1) {
      for (const side of sidesFor(exercise)) {
        await query(
          `insert into session_items
            (id, session_id, exercise_id, exercise_name, set_index, side, target_reps, actual_reps, hold_seconds, unit, completed)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false)`,
          [
            randomUUID(),
            sessionId,
            exercise.id,
            exercise.name,
            setIndex,
            side,
            exercise.reps,
            exercise.reps,
            exercise.holdSeconds,
            exercise.unit,
          ],
        );
      }
    }
  }
}

export async function startSession(
  ownerKey: string,
  routineId: string,
  date: string,
): Promise<string> {
  const routines = await sql<RoutineRow>(
    "select id, slug, name, description, cadence, weekly_target, duration_min, sort_order, archived from routines where owner_key = $1 and id = $2",
    [ownerKey, routineId],
  );
  if (routines.length === 0) throw new Error("Routine not found");

  const existing = await sql<{ id: string }>(
    "select id from sessions where owner_key = $1 and routine_id = $2 and session_date = $3",
    [ownerKey, routineId, date],
  );
  if (existing[0]) return existing[0].id;

  const exerciseRows = await sql<ExerciseRow>(
    `select id, routine_id, name, cue, sets, reps, hold_seconds, unit, per_side, sort_order, archived
     from exercises where owner_key = $1 and routine_id = $2 order by sort_order`,
    [ownerKey, routineId],
  );
  const exercises = exerciseRows.map(mapExercise);
  const sessionId = randomUUID();

  await withTransaction(async (query) => {
    await query(
      `insert into sessions (id, owner_key, routine_id, session_date, completed, notes)
       values ($1, $2, $3, $4, false, '')`,
      [sessionId, ownerKey, routineId, date],
    );
    await insertSessionItems(query, sessionId, exercises);
    await query("delete from rest_days where owner_key = $1 and rest_date = $2", [
      ownerKey,
      date,
    ]);
  });

  return sessionId;
}

export async function saveSession(
  ownerKey: string,
  input: {
    sessionId: string;
    notes: string;
    items: {
      id: string;
      actualReps: number | null;
      holdSeconds: number;
      completed: boolean;
      targetReps: number;
    }[];
    exerciseNotes: Record<string, string>;
  },
) {
  const owned = await sql<{ id: string }>(
    "select id from sessions where owner_key = $1 and id = $2",
    [ownerKey, input.sessionId],
  );
  if (owned.length === 0) throw new Error("Session not found");

  await withTransaction(async (query) => {
    await query("update sessions set notes = $1 where id = $2 and owner_key = $3", [
      input.notes,
      input.sessionId,
      ownerKey,
    ]);
    for (const item of input.items) {
      await query(
        `update session_items
         set actual_reps = $1, hold_seconds = $2, completed = $3, target_reps = $4
         where id = $5 and session_id = $6`,
        [
          item.actualReps,
          item.holdSeconds,
          item.completed,
          item.targetReps,
          item.id,
          input.sessionId,
        ],
      );
    }
    for (const [exerciseId, notes] of Object.entries(input.exerciseNotes)) {
      await query(
        `insert into session_exercise_notes (session_id, exercise_id, notes)
         values ($1, $2, $3)
         on conflict (session_id, exercise_id) do update set notes = excluded.notes`,
        [input.sessionId, exerciseId, notes],
      );
    }
  });
}

export async function completeSession(
  ownerKey: string,
  sessionId: string,
  safety: SafetyStatus,
  notes: string,
) {
  const result = await sql<{ id: string }>(
    `update sessions
     set completed = true, safety = $1, notes = $2, completed_at = now()
     where owner_key = $3 and id = $4
     returning id`,
    [safety, notes, ownerKey, sessionId],
  );
  if (result.length === 0) throw new Error("Session not found");
}

export async function deleteSession(ownerKey: string, sessionId: string) {
  await withTransaction(async (query) => {
    const owned = await query<{ id: string }>(
      "select id from sessions where owner_key = $1 and id = $2",
      [ownerKey, sessionId],
    );
    if (owned.length === 0) throw new Error("Session not found");
    await query("delete from session_exercise_notes where session_id = $1", [sessionId]);
    await query("delete from session_items where session_id = $1", [sessionId]);
    await query("delete from sessions where id = $1 and owner_key = $2", [
      sessionId,
      ownerKey,
    ]);
  });
}

export async function upsertCheckin(
  ownerKey: string,
  input: {
    date: string;
    lowBack: number;
    neckNerve: number;
    aptAwareness: number;
    notes: string;
  },
) {
  const existing = await sql<{ id: string }>(
    "select id from checkins where owner_key = $1 and checkin_date = $2",
    [ownerKey, input.date],
  );
  if (existing[0]) {
    await sql(
      `update checkins
       set low_back = $1, neck_nerve = $2, apt_awareness = $3, notes = $4
       where id = $5 and owner_key = $6`,
      [
        input.lowBack,
        input.neckNerve,
        input.aptAwareness,
        input.notes,
        existing[0].id,
        ownerKey,
      ],
    );
    return existing[0].id;
  }
  const id = randomUUID();
  await sql(
    `insert into checkins (id, owner_key, checkin_date, low_back, neck_nerve, apt_awareness, notes)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      id,
      ownerKey,
      input.date,
      input.lowBack,
      input.neckNerve,
      input.aptAwareness,
      input.notes,
    ],
  );
  return id;
}

export async function upsertRestDay(ownerKey: string, date: string, notes: string) {
  await sql(
    `insert into rest_days (owner_key, rest_date, notes)
     values ($1, $2, $3)
     on conflict (owner_key, rest_date) do update set notes = excluded.notes`,
    [ownerKey, date, notes],
  );
}

export async function deleteRestDay(ownerKey: string, date: string) {
  await sql("delete from rest_days where owner_key = $1 and rest_date = $2", [
    ownerKey,
    date,
  ]);
}

export async function updateSettings(
  ownerKey: string,
  input: { restSeconds?: number; blockStart?: string; displayName?: string },
) {
  const current = await sql<ProfileRow>(
    "select display_name, rest_seconds, block_start from profiles where owner_key = $1",
    [ownerKey],
  );
  if (current.length === 0) throw new Error("Profile not found");
  await sql(
    `update profiles
     set rest_seconds = $1, block_start = $2, display_name = $3
     where owner_key = $4`,
    [
      input.restSeconds ?? current[0].rest_seconds,
      input.blockStart ?? current[0].block_start,
      input.displayName ?? current[0].display_name,
      ownerKey,
    ],
  );
}

export async function saveRoutine(
  ownerKey: string,
  input: {
    id?: string;
    name: string;
    description: string;
    cadence: Cadence;
    weeklyTarget: number;
    durationMin: number;
  },
) {
  if (input.id) {
    const updated = await sql<{ id: string }>(
      `update routines
       set name = $1, description = $2, cadence = $3, weekly_target = $4, duration_min = $5
       where owner_key = $6 and id = $7
       returning id`,
      [
        input.name,
        input.description,
        input.cadence,
        input.weeklyTarget,
        input.durationMin,
        ownerKey,
        input.id,
      ],
    );
    if (updated.length === 0) throw new Error("Routine not found");
    return input.id;
  }

  const count = await sql<{ n: string | number }>(
    "select count(*)::int as n from routines where owner_key = $1",
    [ownerKey],
  );
  const id = randomUUID();
  const slug = `custom-${id.slice(0, 8)}`;
  await sql(
    `insert into routines
      (id, owner_key, slug, name, description, cadence, weekly_target, duration_min, sort_order)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      ownerKey,
      slug,
      input.name,
      input.description,
      input.cadence,
      input.weeklyTarget,
      input.durationMin,
      Number(count[0]?.n ?? 0),
    ],
  );
  return id;
}

export async function saveExercise(
  ownerKey: string,
  input: {
    id?: string;
    routineId: string;
    name: string;
    cue: string;
    sets: number;
    reps: number;
    holdSeconds: number;
    unit: ExerciseUnit;
    perSide: boolean;
  },
) {
  const routine = await sql<{ id: string }>(
    "select id from routines where owner_key = $1 and id = $2",
    [ownerKey, input.routineId],
  );
  if (routine.length === 0) throw new Error("Routine not found");

  if (input.id) {
    const updated = await sql<{ id: string }>(
      `update exercises
       set name = $1, cue = $2, sets = $3, reps = $4, hold_seconds = $5, unit = $6, per_side = $7
       where owner_key = $8 and id = $9 and routine_id = $10
       returning id`,
      [
        input.name,
        input.cue,
        input.sets,
        input.reps,
        input.holdSeconds,
        input.unit,
        input.perSide,
        ownerKey,
        input.id,
        input.routineId,
      ],
    );
    if (updated.length === 0) throw new Error("Exercise not found");
    return input.id;
  }

  const count = await sql<{ n: string | number }>(
    "select count(*)::int as n from exercises where owner_key = $1 and routine_id = $2",
    [ownerKey, input.routineId],
  );
  if (Number(count[0]?.n ?? 0) >= 40) throw new Error("Too many exercises in this routine");
  const id = randomUUID();
  await sql(
    `insert into exercises
      (id, owner_key, routine_id, name, cue, sets, reps, hold_seconds, unit, per_side, sort_order)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      id,
      ownerKey,
      input.routineId,
      input.name,
      input.cue,
      input.sets,
      input.reps,
      input.holdSeconds,
      input.unit,
      input.perSide,
      Number(count[0]?.n ?? 0),
    ],
  );
  return id;
}

export async function archiveExercise(ownerKey: string, exerciseId: string) {
  const updated = await sql<{ id: string }>(
    "update exercises set archived = true where owner_key = $1 and id = $2 returning id",
    [ownerKey, exerciseId],
  );
  if (updated.length === 0) throw new Error("Exercise not found");
}

export async function exportBackup(ownerKey: string, today: string, viewer: Viewer) {
  const state = await loadState(ownerKey, today, viewer);
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    routines: state.routines.map((routine) => {
      const { exercises: _exercises, ...rest } = routine;
      void _exercises;
      return rest;
    }),
    exercises: state.routines.flatMap((routine) => routine.exercises),
    sessions: state.sessions.map((session) => {
      const { items: _items, exerciseNotes: _notes, ...rest } = session;
      void _items;
      void _notes;
      return rest;
    }),
    sessionItems: state.sessions.flatMap((session) => session.items),
    exerciseNotes: state.sessions.flatMap((session) =>
      Object.entries(session.exerciseNotes).map(([exerciseId, notes]) => ({
        sessionId: session.id,
        exerciseId,
        notes,
      })),
    ),
    restDays: state.restDays,
    checkins: state.checkins,
  };
  return payload;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object") throw new Error("Invalid backup");
  return value as Record<string, unknown>;
}

export async function importBackup(ownerKey: string, raw: unknown) {
  const data = asRecord(raw);
  if (data.version !== 1) throw new Error("Unsupported backup version");
  const profile = asRecord(data.profile);
  const routines = Array.isArray(data.routines) ? data.routines : [];
  const exercises = Array.isArray(data.exercises) ? data.exercises : [];
  const sessions = Array.isArray(data.sessions) ? data.sessions : [];
  const sessionItems = Array.isArray(data.sessionItems) ? data.sessionItems : [];
  const exerciseNotes = Array.isArray(data.exerciseNotes) ? data.exerciseNotes : [];
  const restDays = Array.isArray(data.restDays) ? data.restDays : [];
  const checkins = Array.isArray(data.checkins) ? data.checkins : [];

  if (routines.length > 30 || exercises.length > 200 || sessions.length > 2000) {
    throw new Error("Backup is too large");
  }

  await withTransaction(async (query) => {
    const sessionIds = await query<{ id: string }>(
      "select id from sessions where owner_key = $1",
      [ownerKey],
    );
    for (const row of sessionIds) {
      await query("delete from session_exercise_notes where session_id = $1", [row.id]);
      await query("delete from session_items where session_id = $1", [row.id]);
    }
    await query("delete from sessions where owner_key = $1", [ownerKey]);
    await query("delete from exercises where owner_key = $1", [ownerKey]);
    await query("delete from routines where owner_key = $1", [ownerKey]);
    await query("delete from rest_days where owner_key = $1", [ownerKey]);
    await query("delete from checkins where owner_key = $1", [ownerKey]);

    await query(
      `insert into profiles (owner_key, display_name, rest_seconds, block_start)
       values ($1, $2, $3, $4)
       on conflict (owner_key) do update
       set display_name = excluded.display_name,
           rest_seconds = excluded.rest_seconds,
           block_start = excluded.block_start`,
      [
        ownerKey,
        String(profile.displayName ?? ""),
        Number(profile.restSeconds ?? 45),
        String(profile.blockStart ?? ""),
      ],
    );

    const routineIds = new Set<string>();
    for (const item of routines) {
      const routine = asRecord(item);
      const id = String(routine.id ?? randomUUID());
      routineIds.add(id);
      await query(
        `insert into routines
          (id, owner_key, slug, name, description, cadence, weekly_target, duration_min, sort_order, archived)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          ownerKey,
          String(routine.slug ?? `imported-${id.slice(0, 8)}`),
          String(routine.name ?? "Routine"),
          String(routine.description ?? ""),
          routine.cadence === "weekly" ? "weekly" : "daily",
          Number(routine.weeklyTarget ?? 1),
          Number(routine.durationMin ?? 10),
          Number(routine.sortOrder ?? 0),
          Boolean(routine.archived),
        ],
      );
    }

    const exerciseIds = new Set<string>();
    for (const item of exercises) {
      const exercise = asRecord(item);
      const routineId = String(exercise.routineId ?? "");
      if (!routineIds.has(routineId)) continue;
      const id = String(exercise.id ?? randomUUID());
      exerciseIds.add(id);
      await query(
        `insert into exercises
          (id, owner_key, routine_id, name, cue, sets, reps, hold_seconds, unit, per_side, sort_order, archived)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          id,
          ownerKey,
          routineId,
          String(exercise.name ?? "Exercise"),
          String(exercise.cue ?? ""),
          Number(exercise.sets ?? 2),
          Number(exercise.reps ?? 8),
          Number(exercise.holdSeconds ?? 0),
          String(exercise.unit ?? "reps"),
          Boolean(exercise.perSide),
          Number(exercise.sortOrder ?? 0),
          Boolean(exercise.archived),
        ],
      );
    }

    const importedSessions = new Set<string>();
    for (const item of sessions) {
      const session = asRecord(item);
      const routineId = String(session.routineId ?? "");
      if (!routineIds.has(routineId)) continue;
      const id = String(session.id ?? randomUUID());
      importedSessions.add(id);
      await query(
        `insert into sessions
          (id, owner_key, routine_id, session_date, completed, safety, notes, started_at, completed_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          id,
          ownerKey,
          routineId,
          String(session.date ?? ""),
          Boolean(session.completed),
          session.safety ? String(session.safety) : null,
          String(session.notes ?? ""),
          String(session.startedAt ?? new Date().toISOString()),
          session.completedAt ? String(session.completedAt) : null,
        ],
      );
    }

    for (const item of sessionItems) {
      const row = asRecord(item);
      const sessionId = String(row.sessionId ?? "");
      if (!importedSessions.has(sessionId)) continue;
      await query(
        `insert into session_items
          (id, session_id, exercise_id, exercise_name, set_index, side, target_reps, actual_reps, hold_seconds, unit, completed)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          String(row.id ?? randomUUID()),
          sessionId,
          String(row.exerciseId ?? ""),
          String(row.exerciseName ?? ""),
          Number(row.setIndex ?? 0),
          String(row.side ?? ""),
          Number(row.targetReps ?? 0),
          row.actualReps == null ? null : Number(row.actualReps),
          Number(row.holdSeconds ?? 0),
          String(row.unit ?? "reps"),
          Boolean(row.completed),
        ],
      );
    }

    for (const item of exerciseNotes) {
      const row = asRecord(item);
      const sessionId = String(row.sessionId ?? "");
      if (!importedSessions.has(sessionId)) continue;
      await query(
        `insert into session_exercise_notes (session_id, exercise_id, notes)
         values ($1, $2, $3)`,
        [sessionId, String(row.exerciseId ?? ""), String(row.notes ?? "")],
      );
    }

    for (const item of restDays) {
      const row = asRecord(item);
      await query(
        "insert into rest_days (owner_key, rest_date, notes) values ($1, $2, $3)",
        [ownerKey, String(row.date ?? ""), String(row.notes ?? "")],
      );
    }

    for (const item of checkins) {
      const row = asRecord(item);
      await query(
        `insert into checkins (id, owner_key, checkin_date, low_back, neck_nerve, apt_awareness, notes)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          String(row.id ?? randomUUID()),
          ownerKey,
          String(row.date ?? ""),
          Number(row.lowBack ?? 1),
          Number(row.neckNerve ?? 1),
          Number(row.aptAwareness ?? 1),
          String(row.notes ?? ""),
        ],
      );
    }
  });
}

import type { AppState, Milestone, Session, SessionItem } from "./types";

const STATE_KEY = "stability-log-state";
const QUEUE_KEY = "stability-log-queue";

export type QueuedMutation = {
  path: string;
  body: Record<string, unknown>;
};

export function readCachedState(): AppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as AppState) : null;
  } catch {
    return null;
  }
}

export function cacheState(state: AppState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

export function readQueue(): QueuedMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedMutation[]) : [];
  } catch {
    return [];
  }
}

export function writeQueue(queue: QueuedMutation[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export function enqueueMutation(entry: QueuedMutation) {
  writeQueue([...readQueue(), entry]);
}

export function isNetworkFailure(error: unknown) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return error instanceof TypeError;
}

function sidesFor(perSide: boolean) {
  return perSide ? (["left", "right"] as const) : ([""] as const);
}

export function startLocalSession(state: AppState, routineId: string, date: string): AppState {
  const existing = state.sessions.find(
    (session) => session.routineId === routineId && session.date === date,
  );
  if (existing) return state;
  const routine = state.routines.find((item) => item.id === routineId);
  if (!routine) return state;
  const sessionId = `local-${crypto.randomUUID()}`;
  const items: SessionItem[] = [];
  for (const exercise of routine.exercises.filter((item) => !item.archived)) {
    const setCount = exercise.unit === "habit" ? 1 : Math.max(1, exercise.sets);
    for (let setIndex = 0; setIndex < setCount; setIndex += 1) {
      for (const side of sidesFor(exercise.perSide)) {
        items.push({
          id: `local-${crypto.randomUUID()}`,
          sessionId,
          exerciseId: exercise.id,
          exerciseName: exercise.name,
          setIndex,
          side,
          targetReps: exercise.reps,
          actualReps: exercise.reps,
          holdSeconds: exercise.holdSeconds,
          unit: exercise.unit,
          loadValue: exercise.tracksLoad ? exercise.loadValue : null,
          loadUnit: exercise.tracksLoad ? exercise.loadUnit : "",
          completed: false,
        });
      }
    }
  }
  const session: Session = {
    id: sessionId,
    routineId,
    date,
    completed: false,
    safety: null,
    notes: "",
    startedAt: new Date().toISOString(),
    completedAt: null,
    items,
    exerciseNotes: {},
  };
  return {
    ...state,
    sessions: [session, ...state.sessions],
    restDays: state.restDays.filter((day) => day.date !== date),
  };
}

export function applyLocalMutation(
  state: AppState,
  path: string,
  body: Record<string, unknown>,
): AppState {
  if (path === "/api/sessions" && body.action === "start") {
    return startLocalSession(state, String(body.routineId ?? ""), String(body.date ?? ""));
  }
  if (path === "/api/sessions" && body.action === "save") {
    const sessionId = String(body.sessionId ?? "");
    const patches = Array.isArray(body.items) ? body.items : [];
    const notes =
      body.exerciseNotes && typeof body.exerciseNotes === "object"
        ? (body.exerciseNotes as Record<string, string>)
        : {};
    return {
      ...state,
      sessions: state.sessions.map((session) => {
        if (session.id !== sessionId) return session;
        return {
          ...session,
          notes: typeof body.notes === "string" ? body.notes : session.notes,
          exerciseNotes: { ...session.exerciseNotes, ...notes },
          items: session.items.map((item) => {
            const patch = patches.find(
              (row) => row && typeof row === "object" && (row as { id?: string }).id === item.id,
            ) as Record<string, unknown> | undefined;
            if (!patch) return item;
            return {
              ...item,
              actualReps:
                patch.actualReps == null ? item.actualReps : Number(patch.actualReps),
              holdSeconds:
                patch.holdSeconds == null ? item.holdSeconds : Number(patch.holdSeconds),
              completed: Boolean(patch.completed),
              targetReps:
                patch.targetReps == null ? item.targetReps : Number(patch.targetReps),
              loadValue:
                patch.loadValue == null || patch.loadValue === ""
                  ? null
                  : Number(patch.loadValue),
              loadUnit:
                patch.loadUnit === "kg" || patch.loadUnit === "lb" ? patch.loadUnit : item.loadUnit,
            };
          }),
        };
      }),
    };
  }
  if (path === "/api/sessions" && body.action === "complete") {
    const sessionId = String(body.sessionId ?? "");
    return {
      ...state,
      sessions: state.sessions.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              completed: true,
              safety:
                body.safety === "mild_tightness" || body.safety === "tingling_or_pop"
                  ? body.safety
                  : "pain_free",
              notes: typeof body.notes === "string" ? body.notes : session.notes,
              completedAt: new Date().toISOString(),
            }
          : session,
      ),
    };
  }
  if (path === "/api/milestones") {
    const milestones = state.milestones ?? [];
    if (body.action === "delete") {
      return {
        ...state,
        milestones: milestones.filter((item) => item.id !== String(body.id ?? "")),
      };
    }
    if (body.action === "delete-photo") {
      return {
        ...state,
        milestones: milestones.map((item) =>
          item.id === String(body.id ?? "") ? { ...item, photoJpeg: null } : item,
        ),
      };
    }
    const date = typeof body.date === "string" ? body.date : state.today;
    const existing = milestones.find(
      (item) => item.id === body.id || item.date === date,
    );
    const next: Milestone = {
      id: existing?.id ?? `local-${crypto.randomUUID()}`,
      date,
      balanceLeft: Number(body.balanceLeft ?? existing?.balanceLeft ?? 0),
      balanceRight: Number(body.balanceRight ?? existing?.balanceRight ?? 0),
      pelvicControl: Number(body.pelvicControl ?? existing?.pelvicControl ?? 3),
      note: typeof body.note === "string" ? body.note : (existing?.note ?? ""),
      photoJpeg:
        body.photoJpeg === undefined
          ? (existing?.photoJpeg ?? null)
          : typeof body.photoJpeg === "string"
            ? body.photoJpeg
            : null,
    };
    return {
      ...state,
      milestones: [next, ...milestones.filter((item) => item.id !== next.id && item.date !== date)],
    };
  }
  if (path === "/api/checkins") {
    const date = typeof body.date === "string" ? body.date : state.today;
    const next = {
      id: `local-${crypto.randomUUID()}`,
      date,
      lowBack: Number(body.lowBack ?? 1),
      neckNerve: Number(body.neckNerve ?? 1),
      aptAwareness: Number(body.aptAwareness ?? 1),
      notes: typeof body.notes === "string" ? body.notes : "",
    };
    return {
      ...state,
      checkins: [next, ...state.checkins.filter((item) => item.date !== date)],
    };
  }
  return state;
}

export function remapQueuedBody(
  body: Record<string, unknown>,
  localState: AppState,
  serverState: AppState,
) {
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!sessionId.startsWith("local-")) return body;
  const localSession = localState.sessions.find((session) => session.id === sessionId);
  if (!localSession) return body;
  const serverSession = serverState.sessions.find(
    (session) =>
      session.routineId === localSession.routineId && session.date === localSession.date,
  );
  if (!serverSession) return body;
  const items = Array.isArray(body.items)
    ? body.items.map((row) => {
        const item = row as Record<string, unknown>;
        const localItem = localSession.items.find((entry) => entry.id === item.id);
        const serverItem = serverSession.items.find(
          (entry) =>
            entry.exerciseId === localItem?.exerciseId &&
            entry.setIndex === localItem?.setIndex &&
            entry.side === localItem?.side,
        );
        return serverItem ? { ...item, id: serverItem.id } : item;
      })
    : body.items;
  return { ...body, sessionId: serverSession.id, items };
}

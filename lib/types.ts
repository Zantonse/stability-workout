export type Cadence = "daily" | "weekly";
export type ExerciseUnit = "reps" | "breaths" | "hold" | "habit";
export type SafetyStatus = "pain_free" | "mild_tightness" | "tingling_or_pop";
export type Side = "" | "left" | "right";

export type Profile = {
  displayName: string;
  restSeconds: number;
  blockStart: string;
};

export type Exercise = {
  id: string;
  routineId: string;
  name: string;
  cue: string;
  sets: number;
  reps: number;
  holdSeconds: number;
  unit: ExerciseUnit;
  perSide: boolean;
  sortOrder: number;
  archived: boolean;
};

export type Routine = {
  id: string;
  slug: string;
  name: string;
  description: string;
  cadence: Cadence;
  weeklyTarget: number;
  durationMin: number;
  sortOrder: number;
  archived: boolean;
  exercises: Exercise[];
};

export type SessionItem = {
  id: string;
  sessionId: string;
  exerciseId: string;
  exerciseName: string;
  setIndex: number;
  side: Side;
  targetReps: number;
  actualReps: number | null;
  holdSeconds: number;
  unit: ExerciseUnit;
  completed: boolean;
};

export type Session = {
  id: string;
  routineId: string;
  date: string;
  completed: boolean;
  safety: SafetyStatus | null;
  notes: string;
  startedAt: string;
  completedAt: string | null;
  items: SessionItem[];
  exerciseNotes: Record<string, string>;
};

export type RestDay = {
  date: string;
  notes: string;
};

export type Checkin = {
  id: string;
  date: string;
  lowBack: number;
  neckNerve: number;
  aptAwareness: number;
  notes: string;
};

export type Viewer = {
  name: string;
  simulated: boolean;
};

export type AppState = {
  viewer: Viewer;
  today: string;
  profile: Profile;
  routines: Routine[];
  sessions: Session[];
  restDays: RestDay[];
  checkins: Checkin[];
};

export type BackupPayload = {
  version: 1;
  exportedAt: string;
  profile: Profile;
  routines: Omit<Routine, "exercises">[];
  exercises: Exercise[];
  sessions: Omit<Session, "items" | "exerciseNotes">[];
  sessionItems: SessionItem[];
  exerciseNotes: { sessionId: string; exerciseId: string; notes: string }[];
  restDays: RestDay[];
  checkins: Checkin[];
};

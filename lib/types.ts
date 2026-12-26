export type Cadence = "daily" | "weekly";
export type ExerciseUnit = "reps" | "breaths" | "hold" | "habit";
export type SafetyStatus = "pain_free" | "mild_tightness" | "tingling_or_pop";
export type Side = "" | "left" | "right";
export type LoadUnit = "lb" | "kg";
export type RoutinePhase = 0 | 1 | 2 | 3;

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
  repMax: number | null;
  holdSeconds: number;
  unit: ExerciseUnit;
  perSide: boolean;
  tracksLoad: boolean;
  loadValue: number | null;
  loadUnit: LoadUnit;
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
  phase: RoutinePhase;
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
  loadValue: number | null;
  loadUnit: LoadUnit | "";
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

export type PtVisit = {
  id: string;
  date: string;
  provider: string;
  focus: string;
  notes: string;
  nextVisitDate: string | null;
};

export type PtHomework = {
  id: string;
  name: string;
  sets: number;
  reps: number;
  holdSeconds: number;
  cue: string;
  archived: boolean;
  sortOrder: number;
};

export type PtHomeworkCheck = {
  homeworkId: string;
  date: string;
  completed: boolean;
};

export type Milestone = {
  id: string;
  date: string;
  balanceLeft: number;
  balanceRight: number;
  pelvicControl: number;
  note: string;
  photoJpeg: string | null;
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
  ptVisits: PtVisit[];
  ptHomework: PtHomework[];
  ptHomeworkChecks: PtHomeworkCheck[];
  milestones: Milestone[];
};

export type BackupPayload = {
  version: 1 | 2;
  exportedAt: string;
  profile: Profile;
  routines: Omit<Routine, "exercises">[];
  exercises: Exercise[];
  sessions: Omit<Session, "items" | "exerciseNotes">[];
  sessionItems: SessionItem[];
  exerciseNotes: { sessionId: string; exerciseId: string; notes: string }[];
  restDays: RestDay[];
  checkins: Checkin[];
  ptVisits: PtVisit[];
  ptHomework: PtHomework[];
  ptHomeworkChecks: PtHomeworkCheck[];
  milestones: Milestone[];
};

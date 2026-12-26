import { addDays, daysBetween, startOfWeek, weekdayIndex } from "./dates";
import type { AppState, Checkin, Routine, Session } from "./types";

export function completedSessions(sessions: Session[], routineId?: string) {
  return sessions.filter(
    (session) => session.completed && (!routineId || session.routineId === routineId),
  );
}

export function sessionOnDate(sessions: Session[], routineId: string, date: string) {
  return sessions.find(
    (session) => session.routineId === routineId && session.date === date,
  );
}

export function aptStreak(state: AppState, aptRoutineId: string | undefined): number {
  if (!aptRoutineId) return 0;
  const done = new Set(
    completedSessions(state.sessions, aptRoutineId).map((session) => session.date),
  );
  let cursor = done.has(state.today) ? state.today : addDays(state.today, -1);
  let streak = 0;
  while (done.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function weeklyCompletion(state: AppState, routines: Routine[]) {
  const weekStart = startOfWeek(state.today);
  const daysElapsed = daysBetween(weekStart, state.today) + 1;
  const apt = routines.find((routine) => routine.slug === "daily-apt") ?? routines[0];
  const scapula =
    routines.find((routine) => routine.slug === "scapula-neck") ??
    routines.find((routine) => routine.cadence === "weekly");

  const aptDone = apt
    ? completedSessions(state.sessions, apt.id).filter(
        (session) => session.date >= weekStart && session.date <= state.today,
      ).length
    : 0;
  const scapulaDone = scapula
    ? completedSessions(state.sessions, scapula.id).filter(
        (session) => session.date >= weekStart && session.date <= state.today,
      ).length
    : 0;

  const aptTarget = Math.min(daysElapsed, apt?.weeklyTarget ?? 7);
  const scapulaTarget = scapula?.weeklyTarget ?? 3;
  const completed = aptDone + scapulaDone;
  const target = aptTarget + scapulaTarget;
  return {
    weekStart,
    aptDone,
    aptTarget,
    scapulaDone,
    scapulaTarget,
    rate: target === 0 ? 0 : Math.round((completed / target) * 100),
  };
}

export function scapulaRecommendation(state: AppState, routine: Routine | undefined) {
  if (!routine) return { label: "No scapula routine yet", ready: false };
  const weekStart = startOfWeek(state.today);
  const doneThisWeek = completedSessions(state.sessions, routine.id).filter(
    (session) => session.date >= weekStart && session.date <= state.today,
  );
  const last = completedSessions(state.sessions, routine.id)[0];
  if (doneThisWeek.length >= routine.weeklyTarget) {
    return {
      label: `Week target met · ${doneThisWeek.length}/${routine.weeklyTarget}`,
      ready: false,
    };
  }
  if (last?.date === state.today) {
    return { label: "Done today · next session in 1–2 days", ready: false };
  }
  if (last && daysBetween(last.date, state.today) === 1) {
    return { label: "Rest a day if you trained yesterday", ready: true };
  }
  const remaining = routine.weeklyTarget - doneThisWeek.length;
  return {
    label: `Due this week · ${remaining} left`,
    ready: true,
  };
}

export function blockProgress(state: AppState, routines: Routine[]) {
  const start = state.profile.blockStart;
  const dayIndex = Math.max(0, daysBetween(start, state.today));
  const week = Math.min(6, Math.floor(dayIndex / 7) + 1);
  const dayInBlock = Math.min(42, dayIndex + 1);
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const scapula = routines.find((routine) => routine.slug === "scapula-neck");
  const end = addDays(start, 41);

  const aptDone = apt
    ? completedSessions(state.sessions, apt.id).filter(
        (session) => session.date >= start && session.date <= state.today,
      ).length
    : 0;
  const scapulaDone = scapula
    ? completedSessions(state.sessions, scapula.id).filter(
        (session) => session.date >= start && session.date <= state.today,
      ).length
    : 0;

  const weeks = Array.from({ length: 6 }, (_, index) => {
    const weekStart = addDays(start, index * 7);
    const weekEnd = addDays(weekStart, 6);
    const aptCount = apt
      ? completedSessions(state.sessions, apt.id).filter(
          (session) => session.date >= weekStart && session.date <= weekEnd,
        ).length
      : 0;
    const scapulaCount = scapula
      ? completedSessions(state.sessions, scapula.id).filter(
          (session) => session.date >= weekStart && session.date <= weekEnd,
        ).length
      : 0;
    return { week: index + 1, weekStart, weekEnd, aptCount, scapulaCount };
  });

  return {
    start,
    end,
    week,
    dayInBlock,
    aptDone,
    aptTarget: 42,
    scapulaDone,
    scapulaMin: 12,
    scapulaMax: 18,
    weeks,
  };
}

export function suggestedToday(state: AppState, routines: Routine[]) {
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const scapula = routines.find((routine) => routine.slug === "scapula-neck");
  const strength = routines.find((routine) => routine.phase === 2);
  const goata = routines.find((routine) => routine.slug === "daily-goata");
  const weekday = weekdayIndex(state.today);
  const scapulaDay = weekday === 1 || weekday === 3 || weekday === 5;
  const aptDone = Boolean(apt && sessionOnDate(state.sessions, apt.id, state.today)?.completed);
  const weekly = weeklyCompletion(state, routines);

  if (apt && !aptDone) {
    return { routineId: apt.id, group: "phase1" as const, reason: "Daily APT is still open" };
  }
  if (scapula && scapulaDay && weekly.scapulaDone === 0) {
    return {
      routineId: scapula.id,
      group: "phase1" as const,
      reason: "Scapula is 0/3 this week",
    };
  }
  if (scapula && scapulaDay && scapulaRecommendation(state, scapula).ready) {
    return {
      routineId: scapula.id,
      group: "phase1" as const,
      reason: "Scapula day",
    };
  }
  if (strength && !sessionOnDate(state.sessions, strength.id, state.today)?.completed) {
    const done = completedSessions(state.sessions, strength.id).filter(
      (session) => session.date >= weekly.weekStart && session.date <= state.today,
    ).length;
    if (done < strength.weeklyTarget) {
      return { routineId: strength.id, group: "phase2" as const, reason: "Strength is still open this week" };
    }
  }
  if (goata && !sessionOnDate(state.sessions, goata.id, state.today)?.completed) {
    return { routineId: goata.id, group: "goata" as const, reason: "GOATA is still open" };
  }
  if (apt) return { routineId: apt.id, group: "phase1" as const, reason: "Daily APT" };
  return null;
}

export function lastDrillMemory(
  state: AppState,
  exerciseId: string,
  currentSessionId: string,
) {
  const prior = state.sessions.find(
    (session) =>
      session.id !== currentSessionId &&
      session.completed &&
      session.items.some((item) => item.exerciseId === exerciseId),
  );
  if (!prior) return null;
  const items = prior.items.filter((item) => item.exerciseId === exerciseId);
  const unit = items[0]?.unit ?? "reps";
  const note = prior.exerciseNotes[exerciseId]?.trim();
  const feel =
    note ||
    (prior.safety === "mild_tightness"
      ? "mild tightness"
      : prior.safety === "tingling_or_pop"
        ? "stopped"
        : "calm");
  if (unit === "hold") {
    const hold = items[0]?.holdSeconds ?? 0;
    return `Last time: ${hold}s${feel ? ` · ${feel}` : ""}`;
  }
  const reps = items[0]?.actualReps ?? items[0]?.targetReps ?? 0;
  const label = unit === "breaths" ? "breaths" : unit === "habit" ? "check" : "reps";
  return `Last time: ${reps} ${label}${feel ? ` · ${feel}` : ""}`;
}

export function latestCheckin(checkins: Checkin[], date: string) {
  return checkins.find((checkin) => checkin.date === date);
}

export function prescriptionLabel(exercise: {
  sets: number;
  reps: number;
  repMax: number | null;
  unit: string;
  perSide: boolean;
  holdSeconds?: number;
}) {
  if (exercise.unit === "habit") return "habit";
  if (exercise.unit === "hold") {
    const hold =
      exercise.holdSeconds && exercise.repMax && exercise.repMax !== exercise.holdSeconds
        ? `${exercise.holdSeconds}–${exercise.repMax}s`
        : exercise.holdSeconds
          ? `${exercise.holdSeconds}s`
          : `${exercise.reps}s`;
    return `${exercise.sets} × ${hold}${exercise.perSide ? "/side" : ""}`;
  }
  const reps =
    exercise.repMax && exercise.repMax !== exercise.reps
      ? `${exercise.reps}–${exercise.repMax}`
      : String(exercise.reps);
  return `${exercise.sets} × ${reps}${exercise.perSide ? "/side" : ""}`;
}

export function homeworkDone(
  checks: { homeworkId: string; date: string; completed: boolean }[],
  homeworkId: string,
  date: string,
) {
  return checks.some(
    (check) => check.homeworkId === homeworkId && check.date === date && check.completed,
  );
}

export function nextPtVisit(
  visits: { nextVisitDate: string | null }[],
  today: string,
) {
  return (
    visits
      .map((visit) => visit.nextVisitDate)
      .filter((date): date is string => Boolean(date && date >= today))
      .sort()[0] ?? null
  );
}

export function latestMilestone(milestones: AppState["milestones"]) {
  return [...milestones].sort((a, b) => b.date.localeCompare(a.date))[0] ?? null;
}

export function milestoneDue(state: AppState) {
  const latest = latestMilestone(state.milestones ?? []);
  if (!latest) return { due: true, reason: "No milestone logged yet" };
  const days = daysBetween(latest.date, state.today);
  if (days >= 14) {
    return { due: true, reason: `${days} days since the last milestone` };
  }
  return { due: false, reason: `Last logged ${latest.date}` };
}

export function milestoneDeltas(milestones: AppState["milestones"]) {
  const ordered = [...(milestones ?? [])].sort((a, b) => a.date.localeCompare(b.date));
  const first = ordered[0];
  const latest = ordered[ordered.length - 1];
  if (!first || !latest || first.id === latest.id) return null;
  return {
    balanceLeft: latest.balanceLeft - first.balanceLeft,
    balanceRight: latest.balanceRight - first.balanceRight,
    pelvicControl: latest.pelvicControl - first.pelvicControl,
    from: first.date,
    to: latest.date,
  };
}

export function formatDelta(value: number, unit: string) {
  if (value === 0) return `0${unit}`;
  return `${value > 0 ? "+" : ""}${value}${unit}`;
}

export function unitLabel(unit: string, perSide: boolean) {
  const base =
    unit === "breaths"
      ? "breaths"
      : unit === "habit"
        ? "check"
        : unit === "hold"
          ? "holds"
          : "reps";
  return perSide ? `${base}/side` : base;
}

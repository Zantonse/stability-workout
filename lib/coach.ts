import { addDays, daysBetween, formatShortDate } from "./dates";
import {
  aptStreak,
  completedSessions,
  latestMilestone,
  milestoneDeltas,
  scapulaRecommendation,
  sessionOnDate,
  suggestedToday,
  weeklyCompletion,
} from "./stats";
import type { AppState, SafetyStatus, Session } from "./types";

export type CoachAnswer = {
  title: string;
  summary: string;
  points: string[];
  safety: string;
};

const SAFETY =
  "Stay mid-range. Soften locked joints. Stop any drill that tingles, numbs, or pops, and take that note to your hypermobility PT.";

function routineName(state: AppState, routineId: string) {
  return state.routines.find((routine) => routine.id === routineId)?.name ?? "Session";
}

function safetyLabel(safety: SafetyStatus | null) {
  if (safety === "mild_tightness") return "Mild tightness";
  if (safety === "tingling_or_pop") return "Tingling or joint pop";
  if (safety === "pain_free") return "Pain-free";
  return "No feel logged";
}

function windowSessions(state: AppState, days: number) {
  const start = addDays(state.today, -(days - 1));
  return state.sessions.filter((session) => session.date >= start && session.date <= state.today);
}

function completedInWindow(state: AppState, days: number) {
  return windowSessions(state, days).filter((session) => session.completed);
}

function flaggedSessions(state: AppState, days = 30) {
  return completedInWindow(state, days).filter(
    (session) => session.safety === "mild_tightness" || session.safety === "tingling_or_pop",
  );
}

function skippedDrills(session: Session) {
  const byExercise = new Map<string, { name: string; done: number; total: number }>();
  for (const item of session.items) {
    const current = byExercise.get(item.exerciseId) ?? {
      name: item.exerciseName,
      done: 0,
      total: 0,
    };
    current.total += 1;
    if (item.completed) current.done += 1;
    byExercise.set(item.exerciseId, current);
  }
  return [...byExercise.values()].filter((item) => item.done < item.total);
}

function recentSkipped(state: AppState, days = 14) {
  const names = new Map<string, number>();
  for (const session of completedInWindow(state, days)) {
    for (const drill of skippedDrills(session)) {
      names.set(drill.name, (names.get(drill.name) ?? 0) + 1);
    }
  }
  return [...names.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => `${name} (${count} session${count === 1 ? "" : "s"})`);
}

function homeworkLine(state: AppState) {
  const active = state.ptHomework.filter((item) => !item.archived);
  if (active.length === 0) return "No PT homework is on the current list.";
  const left = active.filter(
    (item) =>
      !state.ptHomeworkChecks.some(
        (check) => check.homeworkId === item.id && check.date === state.today && check.completed,
      ),
  );
  if (left.length === 0) return "Today’s PT homework is checked off.";
  return `Homework still open today: ${left.map((item) => item.name).join(", ")}.`;
}

function milestoneLine(state: AppState) {
  const latest = latestMilestone(state.milestones ?? []);
  if (!latest) return "No posture milestone is logged yet.";
  const delta = milestoneDeltas(state.milestones ?? []);
  const trend = delta
    ? ` Since ${formatShortDate(delta.from)}: balance L ${delta.balanceLeft >= 0 ? "+" : ""}${delta.balanceLeft}s, R ${delta.balanceRight >= 0 ? "+" : ""}${delta.balanceRight}s, pelvic control ${delta.pelvicControl >= 0 ? "+" : ""}${delta.pelvicControl}.`
    : "";
  return `Latest milestone ${formatShortDate(latest.date)}: single-leg balance L ${latest.balanceLeft}s / R ${latest.balanceRight}s, pelvic control ${latest.pelvicControl}/5.${trend}`;
}

function phase2Ready(state: AppState) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const strength = routines.find((routine) => routine.phase === 2);
  const streak = aptStreak(state, apt?.id);
  const weekly = weeklyCompletion(state, routines);
  const recentFlags = flaggedSessions(state, 14);
  const tingling = recentFlags.filter((session) => session.safety === "tingling_or_pop");
  const strengthDone = strength
    ? completedSessions(state.sessions, strength.id).filter(
        (session) => session.date >= weekly.weekStart && session.date <= state.today,
      ).length
    : 0;
  const ready =
    streak >= 5 &&
    weekly.scapulaDone >= 1 &&
    tingling.length === 0 &&
    recentFlags.length <= 1;
  return { ready, streak, weekly, tingling, recentFlags, strength, strengthDone };
}

export function answerCoach(state: AppState, question: string): CoachAnswer {
  const text = question.trim().toLowerCase();
  const suggestion = suggestedToday(
    state,
    state.routines.filter((routine) => !routine.archived),
  );
  const suggested = suggestion
    ? state.routines.find((routine) => routine.id === suggestion.routineId)
    : null;
  const flags = flaggedSessions(state, 30);
  const skipped = recentSkipped(state);
  const last30 = completedInWindow(state, 30);

  if (/30 days|last month|summar/.test(text)) {
    const painFree = last30.filter((session) => session.safety === "pain_free").length;
    const mild = last30.filter((session) => session.safety === "mild_tightness").length;
    const tingle = last30.filter((session) => session.safety === "tingling_or_pop").length;
    return {
      title: "Last 30 days",
      summary: `${last30.length} completed session${last30.length === 1 ? "" : "s"} in the last 30 days. ${painFree} pain-free, ${mild} mild tightness, ${tingle} tingling or joint pop.`,
      points: [
        milestoneLine(state),
        homeworkLine(state),
        skipped.length > 0
          ? `Drills left unfinished: ${skipped.join("; ")}.`
          : "No unfinished drills stood out in the last two weeks.",
        flags.length > 0
          ? `Symptom flags: ${flags
              .slice(0, 5)
              .map(
                (session) =>
                  `${formatShortDate(session.date)} ${routineName(state, session.routineId)} · ${safetyLabel(session.safety)}${session.notes ? ` · ${session.notes}` : ""}`,
              )
              .join("; ")}.`
          : "No mild-tightness or tingling flags in the last 30 days.",
      ],
      safety: SAFETY,
    };
  }

  if (/tingl|numb|pop|neck|shoulder|dial back/.test(text)) {
    const neckFlags = flags.filter((session) => {
      const routine = state.routines.find((item) => item.id === session.routineId);
      return routine?.slug === "scapula-neck" || session.safety === "tingling_or_pop";
    });
    return {
      title: "Dial the neck and shoulders back",
      summary:
        neckFlags.length > 0
          ? `Your log has ${neckFlags.length} recent neck, shoulder, or tingling flag${neckFlags.length === 1 ? "" : "s"}. Shrink the range before adding load.`
          : "No recent tingling flag is saved, but a new tingle still means stop that drill today.",
      points: [
        "Skip wall slides, incline push-ups, and any direct neck drill for the rest of today if the tingle is still there.",
        "Keep only quiet breathing and a tiny chin nod if your PT already cleared that drill and it stays numbness-free.",
        "Do not add deep neck flexor or lower-trap work until your hypermobility PT clears it.",
        neckFlags[0]
          ? `Most recent flag: ${formatShortDate(neckFlags[0].date)} · ${safetyLabel(neckFlags[0].safety)}${neckFlags[0].notes ? ` · ${neckFlags[0].notes}` : ""}.`
          : "Log the feel on the session so the next brief includes the date.",
      ],
      safety: SAFETY,
    };
  }

  if (/hip|tennis|tight|swap|run/.test(text)) {
    const strengthToday = state.routines.find((routine) => routine.phase === 2);
    const trainedYesterday = strengthToday
      ? Boolean(
          completedSessions(state.sessions, strengthToday.id).find(
            (session) => daysBetween(session.date, state.today) === 1,
          ),
        )
      : false;
    return {
      title: "Swap for a tight hip",
      summary: trainedYesterday
        ? "Phase 2 was logged yesterday, so today is a better day for the daily APT session than more loaded hip work."
        : "Keep the pelvis quiet and drop the drill that loads the tight hip until the joint feels calm.",
      points: [
        "Swap wall-press holds and split squats for 90/90 breathing, short-range heel marches, and a soft-knee check.",
        "If you still want hip work, keep the wall press to the low end of the hold and stop before any click or pinch.",
        "Skip passive hip-flexor stretching after tennis. A locked or hanging stretch can irritate a hypermobile hip.",
        trainedYesterday
          ? "Rest a day from loaded strength if the hip still feels tight tonight."
          : "If the tightness is new or sharp, log Mild tightness and keep tomorrow’s session smaller.",
      ],
      safety: SAFETY,
    };
  }

  if (/phase 2|ready|strength|progress/.test(text)) {
    const status = phase2Ready(state);
    return {
      title: status.ready ? "Phase 2 looks reasonable" : "Stay with Phase 2 as written",
      summary: status.ready
        ? `APT streak is ${status.streak} days, scapula is ${status.weekly.scapulaDone}/${status.weekly.scapulaTarget} this week, and the last two weeks have no tingling flags.`
        : `Not a day to add load. APT streak is ${status.streak} days, scapula is ${status.weekly.scapulaDone}/${status.weekly.scapulaTarget} this week, and recent flags: ${status.recentFlags.length}.`,
      points: [
        status.strength
          ? `Structural Strength this week: ${status.strengthDone}/${status.strength.weeklyTarget}.`
          : "Structural Strength is not on the current plan.",
        status.tingling.length > 0
          ? "A tingling or joint-pop flag is still inside the last 14 days. Keep Phase 2 at the current prescription."
          : "No tingling flag in the last 14 days.",
        "Readiness here means keep the current Phase 2 drills with soft joints. It does not mean adding heavier loads or end-range work.",
        milestoneLine(state),
      ],
      safety: SAFETY,
    };
  }

  const apt = state.routines.find((routine) => routine.slug === "daily-apt");
  const aptToday = apt ? sessionOnDate(state.sessions, apt.id, state.today) : null;
  const scapula = state.routines.find((routine) => routine.slug === "scapula-neck");
  const scapulaNote = scapula ? scapulaRecommendation(state, scapula).label : "";
  return {
    title: "What to do today",
    summary: suggested
      ? `${suggested.name} is the suggested session. ${suggestion?.reason ?? ""}`.trim()
      : "Open Today and pick the session that matches how the joints feel.",
    points: [
      aptToday?.completed
        ? "Daily APT is already completed today."
        : "Daily APT is still open if the suggested session is something else.",
      scapulaNote ? `Scapula: ${scapulaNote}.` : "Scapula stays at 2–3 sessions a week.",
      homeworkLine(state),
      flags[0]
        ? `Latest symptom flag: ${formatShortDate(flags[0].date)} · ${safetyLabel(flags[0].safety)}.`
        : "No recent mild-tightness or tingling flag is saved.",
      skipped.length > 0 ? `Recently unfinished: ${skipped.join("; ")}.` : "Recent sessions look complete.",
    ],
    safety: SAFETY,
  };
}

export function buildAppointmentBrief(state: AppState) {
  const last30 = completedInWindow(state, 30);
  const flags = flaggedSessions(state, 30);
  const routines = state.routines.filter((routine) => !routine.archived);
  const weekly = weeklyCompletion(state, routines);
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const homework = state.ptHomework.filter((item) => !item.archived);
  const visits = state.ptVisits.slice(0, 3);
  const lines = [
    "Stability Log · PT appointment brief",
    `Prepared ${state.today} for ${state.profile.displayName || state.viewer.name}`,
    "",
    "Last 30 days",
    `- Completed sessions: ${last30.length}`,
    `- APT streak: ${aptStreak(state, apt?.id)} days`,
    `- This week: APT ${weekly.aptDone}/${weekly.aptTarget}, scapula ${weekly.scapulaDone}/${weekly.scapulaTarget}`,
    `- Pain-free: ${last30.filter((session) => session.safety === "pain_free").length}`,
    `- Mild tightness: ${last30.filter((session) => session.safety === "mild_tightness").length}`,
    `- Tingling or joint pop: ${last30.filter((session) => session.safety === "tingling_or_pop").length}`,
    "",
    "Active plan",
    ...routines.map((routine) => {
      const drills = routine.exercises
        .filter((exercise) => !exercise.archived)
        .map((exercise) => exercise.name)
        .join(", ");
      return `- ${routine.name}: ${drills}`;
    }),
    "",
    "Symptom flags",
    ...(flags.length === 0
      ? ["- None logged in the last 30 days."]
      : flags.map((session) => {
          const notes = [session.notes, ...Object.values(session.exerciseNotes)]
            .map((note) => note.trim())
            .filter(Boolean)
            .join(" · ");
          return `- ${session.date} · ${routineName(state, session.routineId)} · ${safetyLabel(session.safety)}${notes ? ` · ${notes}` : ""}`;
        })),
    "",
    "Milestones",
    `- ${milestoneLine(state)}`,
    "",
    "PT homework",
    ...(homework.length === 0
      ? ["- No current homework."]
      : homework.map((item) => {
          const done = state.ptHomeworkChecks.filter(
            (check) => check.homeworkId === item.id && check.completed && check.date >= addDays(state.today, -29),
          ).length;
          return `- ${item.name}: ${item.sets} × ${item.holdSeconds ? `${item.holdSeconds}s` : item.reps} · checked ${done} day${done === 1 ? "" : "s"} in 30`;
        })),
    "",
    "Recent visits",
    ...(visits.length === 0
      ? ["- No PT visits logged."]
      : visits.map(
          (visit) =>
            `- ${visit.date} · ${visit.provider}${visit.focus ? ` · ${visit.focus}` : ""}${visit.notes ? ` · ${visit.notes}` : ""}`,
        )),
    "",
    SAFETY,
  ];
  return lines.join("\n");
}

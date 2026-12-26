"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { AIRPLANE_GOATA_DRILLS, AIRPLANE_SLUG, GOATA_SLUG, PT_CLEARANCE_NOTE } from "@/lib/defaults";
import { formatLongDate, formatShortDate } from "@/lib/dates";
import {
  aptStreak,
  homeworkDone,
  latestCheckin,
  milestoneDue,
  nextPtVisit,
  prescriptionLabel,
  scapulaRecommendation,
  sessionOnDate,
  suggestedToday,
  weeklyCompletion,
} from "@/lib/stats";
import type { AppState, Routine } from "@/lib/types";

type Props = {
  state: AppState;
  busy: boolean;
  onStart: (routineId: string, date: string) => Promise<void>;
  onCheckin: (payload: Record<string, unknown>) => Promise<unknown>;
  onRest: () => Promise<unknown>;
  onOpenPt: () => void;
  onOpenMilestones: () => void;
  onCheckHomework: (homeworkId: string, completed: boolean) => Promise<unknown>;
};

type GroupId = "phase1" | "phase2" | "goata" | "custom";

type SessionGroup = {
  id: GroupId;
  kicker: string;
  label: string;
  title: string;
  routines: Routine[];
};

function cadenceTag(routine: Routine) {
  if (routine.slug === AIRPLANE_SLUG) return "Travel / Seat";
  if (routine.slug === GOATA_SLUG) return "Daily";
  if (routine.phase === 2 || routine.slug === "scapula-neck") return "2–3× / week";
  if (routine.slug === "daily-apt" || routine.phase === 1) return "Daily";
  return routine.cadence === "daily" ? "Daily" : "2–3× / week";
}

function routineImage(slug: string) {
  if (slug === "scapula-neck") return "/images/scapula-wall.jpg";
  if (slug === "daily-apt") return "/images/apt-floor.jpg";
  if (slug === AIRPLANE_SLUG) return "/images/hero-studio.jpg";
  if (slug === GOATA_SLUG) return "/images/progress-still.jpg";
  return "/images/runner-studio.jpg";
}

function routineDoneToday(state: AppState, routine: Routine) {
  return Boolean(sessionOnDate(state.sessions, routine.id, state.today)?.completed);
}

function routineSettledToday(state: AppState, routine: Routine) {
  if (routineDoneToday(state, routine)) return true;
  if (routine.cadence !== "weekly") return false;
  return !scapulaRecommendation(state, routine).ready;
}

function groupDoneToday(state: AppState, routines: Routine[]) {
  const required = routines.filter((routine) => routine.slug !== AIRPLANE_SLUG);
  return required.length > 0 && required.every((routine) => routineSettledToday(state, routine));
}

const PHASE1_ORDER = ["daily-apt", "scapula-neck", AIRPLANE_SLUG];

function orderedPhase1(routines: Routine[]) {
  return [...routines].sort((a, b) => {
    const ai = PHASE1_ORDER.indexOf(a.slug);
    const bi = PHASE1_ORDER.indexOf(b.slug);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

function buildGroups(routines: Routine[]): SessionGroup[] {
  const phase1 = orderedPhase1(routines.filter((routine) => routine.phase === 1));
  const phase2 = routines.filter((routine) => routine.phase === 2);
  const goata = routines.filter(
    (routine) => routine.phase === 3 || routine.slug === GOATA_SLUG,
  );
  const custom = routines.filter(
    (routine) => routine.phase === 0 && routine.slug !== GOATA_SLUG,
  );
  const groups: SessionGroup[] = [];
  if (phase1.length > 0) {
    groups.push({
      id: "phase1",
      kicker: "Phase 1",
      label: "Daily",
      title: "Phase 1 · Daily",
      routines: phase1,
    });
  }
  if (phase2.length > 0) {
    groups.push({
      id: "phase2",
      kicker: "Phase 2",
      label: "2–3× / wk",
      title: "Phase 2 · Strength",
      routines: phase2,
    });
  }
  if (goata.length > 0) {
    groups.push({
      id: "goata",
      kicker: "GOATA",
      label: "2–3 min",
      title: "GOATA Recode",
      routines: goata,
    });
  }
  if (custom.length > 0) {
    groups.push({
      id: "custom",
      kicker: "Custom",
      label: "Yours",
      title: "Custom",
      routines: custom,
    });
  }
  return groups;
}

function initialGroupId(state: AppState, groups: SessionGroup[]): GroupId {
  const open = groups.find((group) => !groupDoneToday(state, group.routines));
  return open?.id ?? groups[0]?.id ?? "phase1";
}

function initialRoutineId(state: AppState, routines: Routine[]) {
  const open = routines.find(
    (routine) => routine.slug !== AIRPLANE_SLUG && !routineSettledToday(state, routine),
  );
  return open?.id ?? routines.find((routine) => routine.slug !== AIRPLANE_SLUG)?.id ?? routines[0]?.id ?? "";
}

export function TodayView({
  state,
  busy,
  onStart,
  onCheckin,
  onRest,
  onOpenPt,
  onOpenMilestones,
  onCheckHomework,
}: Props) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const groups = useMemo(() => buildGroups(routines), [routines]);
  const apt = routines.find((routine) => routine.slug === "daily-apt") ?? routines[0];
  const weekly = weeklyCompletion(state, routines);
  const streak = aptStreak(state, apt?.id);
  const restToday = state.restDays.some((day) => day.date === state.today);
  const checkin = latestCheckin(state.checkins, state.today);
  const homework = state.ptHomework.filter((item) => !item.archived);
  const upcomingVisit = nextPtVisit(state.ptVisits, state.today);
  const homeworkLeft = homework.filter(
    (item) => !homeworkDone(state.ptHomeworkChecks, item.id, state.today),
  ).length;
  const milestone = milestoneDue(state);

  const suggestion = suggestedToday(state, routines);
  const [groupId, setGroupId] = useState<GroupId>(
    () => suggestion?.group ?? initialGroupId(state, groups),
  );
  const selectedGroup = groups.find((group) => group.id === groupId) ?? groups[0];
  const [routineId, setRoutineId] = useState(
    () => suggestion?.routineId ?? initialRoutineId(state, selectedGroup?.routines ?? []),
  );
  const [drillsOpen, setDrillsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const selectedRoutine =
    selectedGroup?.routines.find((routine) => routine.id === routineId) ??
    selectedGroup?.routines[0];

  function selectGroup(next: SessionGroup) {
    setGroupId(next.id);
    setRoutineId(initialRoutineId(state, next.routines));
    setDrillsOpen(false);
  }

  return (
    <div className="today-screen">
      <section className="hero today-hero">
        <Image src="/images/hero-studio.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" priority />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">{formatLongDate(state.today)}</p>
          <h1 className="display">
            Stay <em>mid-range.</em>
          </h1>
          <p className="lede today-hero-lede">
            Soft knees, quiet ribs. Stop if anything tingles or pops.
          </p>
        </div>
      </section>

      <div className="today-layout">
      {milestone.due ? (
        <button type="button" className="milestone-due" onClick={onOpenMilestones}>
          Milestone due · {milestone.reason}
        </button>
      ) : null}

      <section className="stat-row today-stats">
        <div className="glass stat">
          <span>Streak</span>
          <strong>{streak}d</strong>
        </div>
        <div className="glass stat">
          <span>This week</span>
          <strong>{weekly.rate}%</strong>
        </div>
        <div className="glass stat">
          <span>Scapula</span>
          <strong>
            {weekly.scapulaDone}/{weekly.scapulaTarget}
          </strong>
        </div>
      </section>

      <div className="today-primary">
      {groups.length > 0 ? (
        <div
          className="session-switch"
          role="tablist"
          aria-label="Workout sessions"
          style={{ gridTemplateColumns: `repeat(${groups.length}, minmax(0, 1fr))` }}
        >
          {groups.map((group) => {
            const done = groupDoneToday(state, group.routines);
            const selected = group.id === selectedGroup?.id;
            const recommended = suggestion?.group === group.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={`${group.title}${done ? ", done today" : ""}${recommended ? ", recommended" : ""}`}
                className="session-tab"
                onClick={() => selectGroup(group)}
              >
                <span className="session-tab-kicker">{group.kicker}</span>
                <span className="session-tab-label">{group.label}</span>
                {recommended ? <span className="session-rec">Recommended</span> : null}
                {done ? (
                  <span className="session-check" aria-hidden="true">
                    ✓
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {selectedRoutine ? (
        <RoutineCard
          routine={selectedRoutine}
          phaseRoutines={selectedGroup && selectedGroup.routines.length > 1 ? selectedGroup.routines : []}
          recommendedId={suggestion?.routineId ?? ""}
          state={state}
          busy={busy}
          drillsOpen={drillsOpen}
          onToggleDrills={() => setDrillsOpen((open) => !open)}
          onSelectRoutine={(id) => {
            setRoutineId(id);
            setDrillsOpen(false);
          }}
          onStart={onStart}
        />
      ) : null}
      </div>

      <div className="today-aside-pt">
      <section className="glass today-pt">
        <div>
          <p className="kicker">Clinic</p>
          <h2 className="display today-pt-title">PT Log</h2>
          <p className="lede today-pt-note">
            {upcomingVisit
              ? `Next visit · ${formatShortDate(upcomingVisit)}`
              : "Visits and therapist homework"}
            {homework.length > 0
              ? ` · ${homeworkLeft === 0 ? "Homework done" : `${homeworkLeft} homework left`}`
              : ""}
          </p>
          <p className="today-pt-clearance">{PT_CLEARANCE_NOTE}</p>
        </div>
        <button type="button" className="btn-ghost today-pt-open" onClick={onOpenPt}>
          Open
        </button>
      </section>

      {homework.length > 0 && homeworkLeft > 0 ? (
        <div className="today-homework">
          {homework.map((item) => {
            const done = homeworkDone(state.ptHomeworkChecks, item.id, state.today);
            if (done) return null;
            return (
              <button
                key={item.id}
                type="button"
                disabled={busy}
                className="today-homework-item"
                onClick={() => void onCheckHomework(item.id, true)}
              >
                <span>{item.name}</span>
                <span>Check</span>
              </button>
            );
          })}
        </div>
      ) : null}
      </div>
      </div>

      <button
        type="button"
        className="today-more-toggle"
        aria-expanded={moreOpen}
        onClick={() => setMoreOpen((open) => !open)}
      >
        {moreOpen ? "Hide check-in and rest" : "Check-in and rest day"}
      </button>

      {moreOpen ? (
        <>
          <CheckinCard
            key={checkin?.id ?? "new"}
            initial={checkin}
            busy={busy}
            onSave={onCheckin}
          />
          <section className="glass" style={{ padding: 18, marginTop: 12 }}>
            <p className="kicker">Recovery</p>
            <h2 className="display" style={{ margin: "8px 0 0", fontSize: "1.7rem" }}>
              Rest day
            </h2>
            <p className="lede">
              Recovery counts. Mark today if you are skipping loaded work on purpose.
            </p>
            <button
              type="button"
              disabled={busy || restToday}
              onClick={() => void onRest()}
              className="btn-ghost"
              style={{ marginTop: 16 }}
            >
              {restToday ? "Rest day logged" : "Log today as rest"}
            </button>
          </section>
        </>
      ) : null}
    </div>
  );
}

function phaseRoutineLabel(routine: Routine) {
  if (routine.slug === "daily-apt") return "APT";
  if (routine.slug === "scapula-neck") return "Scapula";
  if (routine.slug === AIRPLANE_SLUG) return "Airplane";
  return routine.name;
}

function durationLabel(routine: Routine) {
  if (routine.slug === GOATA_SLUG) return "~2–3 min";
  return `~${routine.durationMin} min`;
}

function RoutineCard({
  routine,
  phaseRoutines,
  recommendedId,
  state,
  busy,
  drillsOpen,
  onToggleDrills,
  onSelectRoutine,
  onStart,
}: {
  routine: Routine;
  phaseRoutines: Routine[];
  recommendedId: string;
  state: AppState;
  busy: boolean;
  drillsOpen: boolean;
  onToggleDrills: () => void;
  onSelectRoutine: (routineId: string) => void;
  onStart: (routineId: string, date: string) => Promise<void>;
}) {
  const session = sessionOnDate(state.sessions, routine.id, state.today);
  const exercises = routine.exercises.filter((exercise) => !exercise.archived);
  const recommendation =
    routine.slug === "scapula-neck" || routine.phase === 2
      ? scapulaRecommendation(state, routine)
      : null;
  const summary = durationLabel(routine);
  const doneSets = session?.items.filter((item) => item.completed).length ?? 0;
  const totalSets = session?.items.length ?? 0;
  return (
    <section className="glass routine today-routine">
      {phaseRoutines.length > 1 ? (
        <div className="session-subs" role="tablist" aria-label="Phase 1 sessions">
          {phaseRoutines.map((item) => {
            const done = routineDoneToday(state, item);
            const selected = item.id === routine.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className="session-sub"
                onClick={() => onSelectRoutine(item.id)}
              >
                {phaseRoutineLabel(item)}
                {done ? <span aria-hidden="true"> ✓</span> : null}
                {item.id === recommendedId ? <span className="session-sub-rec">Recommended</span> : null}
              </button>
            );
          })}
        </div>
      ) : null}
      <div
        className={
          routine.slug === AIRPLANE_SLUG
            ? "routine-media today-routine-media today-routine-media-airplane"
            : "routine-media today-routine-media"
        }
      >
        <Image src={routineImage(routine.slug)} alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="media-copy">
          <p className="kicker">
            {routine.slug === GOATA_SLUG
              ? "Daily GOATA"
              : routine.slug === AIRPLANE_SLUG
                ? "Phase 1 · Airplane"
                : routine.phase === 2
                  ? "Phase 2"
                  : routine.phase === 1
                    ? "Phase 1"
                    : "Custom"}{" "}
            · <span className="today-drill-count">{exercises.length} drills</span>
          </p>
          <h2 className="display today-routine-title">{routine.name}</h2>
        </div>
      </div>
      <div className="routine-body">
        <div className="today-meta">
          <p className="today-cadence">{cadenceTag(routine)}</p>
          <p className="lede today-routine-summary">{summary}</p>
        </div>
        {recommendation ? (
          <p className="today-phase2-note">{recommendation.label}</p>
        ) : null}
        {routine.phase === 2 ? (
          <p className="today-phase2-note">Space around Monday runs and tennis.</p>
        ) : null}
        {session?.completed ? (
          <p className="lede" style={{ marginTop: 4 }}>
            Completed today
          </p>
        ) : null}
        {session && !session.completed ? (
          <p className="lede" style={{ marginTop: 4 }}>
            In progress · {doneSets}/{totalSets} sets checked
          </p>
        ) : null}
        {routine.slug === GOATA_SLUG ? (
          <p className="today-phase2-note">Mid-range only. Stop if a hip pops, pinches, or tingles.</p>
        ) : null}
        <button
          type="button"
          disabled={busy}
          onClick={() => void onStart(routine.id, state.today)}
          className="btn-start"
        >
          {session?.completed
            ? "Review Workout"
            : session
              ? "Continue Workout"
              : "Start Workout"}
        </button>
        <button
          type="button"
          className="today-drills-toggle"
          aria-expanded={drillsOpen}
          onClick={onToggleDrills}
        >
          {drillsOpen ? "Hide drills" : "Preview drills"}
        </button>
        {drillsOpen ? (
          <ul className="today-drill-list">
            {exercises.map((exercise, index) => {
              const previous = exercises[index - 1]?.name ?? "";
              const showIso =
                exercise.name === "Seated Soft-Knee Quad Set" &&
                previous !== "Seated Soft-Knee Quad Set";
              const showGoata =
                AIRPLANE_GOATA_DRILLS.includes(
                  exercise.name as (typeof AIRPLANE_GOATA_DRILLS)[number],
                ) &&
                !AIRPLANE_GOATA_DRILLS.includes(
                  previous as (typeof AIRPLANE_GOATA_DRILLS)[number],
                );
              return (
                <li key={exercise.id}>
                  {showIso ? <p className="kicker today-drill-group">Knee and leg isometrics</p> : null}
                  {showGoata ? <p className="kicker today-drill-group">GOATA airplane</p> : null}
                  <div className="exercise-row">
                    <span>{exercise.name}</span>
                    <span>{prescriptionLabel(exercise)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

function CheckinCard({
  initial,
  busy,
  onSave,
}: {
  initial: AppState["checkins"][number] | undefined;
  busy: boolean;
  onSave: (payload: Record<string, unknown>) => Promise<unknown>;
}) {
  const [lowBack, setLowBack] = useState(initial?.lowBack ?? 2);
  const [neckNerve, setNeckNerve] = useState(initial?.neckNerve ?? 1);
  const [aptAwareness, setAptAwareness] = useState(initial?.aptAwareness ?? 3);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saved, setSaved] = useState(Boolean(initial));

  return (
    <section className="glass" style={{ padding: 18, marginTop: 12 }}>
      <p className="kicker">Daily signal</p>
      <h2 className="display" style={{ margin: "8px 0 0", fontSize: "1.7rem" }}>
        Symptom & posture check-in
      </h2>
      <p className="lede">
        1 is quiet and easy. 5 is loud. Awareness is the exception: 5 means you kept
        catching a forward pelvis and resetting it.
      </p>
      <ScoreRow label="Low-back tightness" value={lowBack} onChange={setLowBack} />
      <ScoreRow
        label="Base-of-neck nerve symptoms"
        value={neckNerve}
        onChange={setNeckNerve}
      />
      <ScoreRow
        label="Standing APT awareness"
        value={aptAwareness}
        onChange={setAptAwareness}
      />
      <label style={{ display: "block", marginTop: 16, fontSize: 14, fontWeight: 600 }}>
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          className="area"
          placeholder="Optional: what you noticed standing, walking, or lying down"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          void onSave({ lowBack, neckNerve, aptAwareness, notes }).then(() =>
            setSaved(true),
          )
        }
        className="btn-ink"
        style={{ marginTop: 16 }}
      >
        {saved ? "Update check-in" : "Save check-in"}
      </button>
    </section>
  );
}

function ScoreRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <fieldset style={{ margin: "16px 0 0", border: 0, padding: 0 }}>
      <legend style={{ fontSize: 14, fontWeight: 600 }}>{label}</legend>
      <div className="score-grid" style={{ marginTop: 8 }}>
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            aria-pressed={value === score}
            onClick={() => onChange(score)}
            className="score-btn"
          >
            {score}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

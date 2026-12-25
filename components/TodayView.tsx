"use client";

import Image from "next/image";
import { useState } from "react";
import { GOATA_SAFETY, GOATA_SLUG } from "@/lib/defaults";
import { formatLongDate, formatShortDate } from "@/lib/dates";
import {
  aptStreak,
  homeworkDone,
  latestCheckin,
  nextPtVisit,
  prescriptionLabel,
  scapulaRecommendation,
  sessionOnDate,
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
  onCheckHomework: (homeworkId: string, completed: boolean) => Promise<unknown>;
};

function routineImage(slug: string) {
  if (slug === "scapula-neck") return "/images/scapula-wall.jpg";
  if (slug === "daily-apt") return "/images/apt-floor.jpg";
  if (slug === GOATA_SLUG) return "/images/progress-still.jpg";
  return "/images/runner-studio.jpg";
}

export function TodayView({
  state,
  busy,
  onStart,
  onCheckin,
  onRest,
  onOpenPt,
  onCheckHomework,
}: Props) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const phase1 = routines.filter((routine) => routine.phase === 1);
  const phase2 = routines.filter((routine) => routine.phase === 2);
  const goata = routines.filter(
    (routine) => routine.phase === 3 || routine.slug === GOATA_SLUG,
  );
  const custom = routines.filter(
    (routine) => routine.phase === 0 && routine.slug !== GOATA_SLUG,
  );
  const apt = routines.find((routine) => routine.slug === "daily-apt") ?? routines[0];
  const weekly = weeklyCompletion(state, routines);
  const streak = aptStreak(state, apt?.id);
  const restToday = state.restDays.some((day) => day.date === state.today);
  const checkin = latestCheckin(state.checkins, state.today);
  const homework = state.ptHomework.filter((item) => !item.archived);
  const upcomingVisit = nextPtVisit(state.ptVisits, state.today);

  return (
    <div>
      <section className="hero">
        <Image src="/images/hero-studio.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" priority />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">{formatLongDate(state.today)}</p>
          <h1 className="display">
            Stay <em>mid-range.</em>
          </h1>
          <p className="lede" style={{ color: "rgba(245,247,251,0.82)" }}>
            Soft knees, quiet ribs, pelvis stacked. Stop any drill that tingles, pops, or
            makes a joint feel loose.
          </p>
        </div>
      </section>

      <section className="stat-row">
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

      <PhaseHeading
        kicker="Phase 1"
        title="Foundation & Activation"
        note="Daily APT and scapula work come first. Stay here for 2–3 weeks before loading Phase 2."
      />
      {phase1.map((routine) => (
        <RoutineCard
          key={routine.id}
          routine={routine}
          state={state}
          busy={busy}
          onStart={onStart}
        />
      ))}

      <PhaseHeading
        kicker="Phase 2"
        title="Structural Strength"
        note="Preview or start anytime. Phase 1 comes first for 2–3 weeks."
      />
      {phase2.map((routine) => (
        <RoutineCard
          key={routine.id}
          routine={routine}
          state={state}
          busy={busy}
          onStart={onStart}
        />
      ))}

      {goata.length > 0 ? (
        <>
          <PhaseHeading
            kicker="Daily"
            title="GOATA Recode"
            note="2–3 minutes of supported groundwork. Keep it easy enough to repeat every day."
          />
          <p className="banner" style={{ marginTop: 0 }}>
            {GOATA_SAFETY}
          </p>
          {goata.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              state={state}
              busy={busy}
              onStart={onStart}
            />
          ))}
        </>
      ) : null}

      {custom.length > 0 ? (
        <>
          <PhaseHeading kicker="Custom" title="Your routines" />
          {custom.map((routine) => (
            <RoutineCard
              key={routine.id}
              routine={routine}
              state={state}
              busy={busy}
              onStart={onStart}
            />
          ))}
        </>
      ) : null}

      <section className="glass" style={{ padding: 18, marginBottom: 18 }}>
        <p className="kicker">Clinic</p>
        <h2 className="display" style={{ margin: "8px 0 0", fontSize: "2rem" }}>
          PT Log
        </h2>
        <p className="lede">
          {upcomingVisit
            ? `Next visit · ${formatShortDate(upcomingVisit)}`
            : "Log visits and keep therapist homework beside today’s training."}
        </p>
        {homework.length > 0 ? (
          <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
            {homework.map((item) => {
              const done = homeworkDone(state.ptHomeworkChecks, item.id, state.today);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={busy}
                  className="set-toggle"
                  data-done={done ? "true" : "false"}
                  onClick={() => void onCheckHomework(item.id, !done)}
                >
                  <span>{item.name}</span>
                  <span>{done ? "Done" : "Tap to check"}</span>
                </button>
              );
            })}
          </div>
        ) : null}
        <button
          type="button"
          className="btn-ghost"
          style={{ marginTop: 16 }}
          onClick={onOpenPt}
        >
          Open PT Log
        </button>
      </section>

      <CheckinCard
        key={checkin?.id ?? "new"}
        initial={checkin}
        busy={busy}
        onSave={onCheckin}
      />

      <section className="glass" style={{ padding: 18, marginTop: 18 }}>
        <p className="kicker">Recovery</p>
        <h2 className="display" style={{ margin: "8px 0 0", fontSize: "2rem" }}>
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
    </div>
  );
}

function PhaseHeading({
  kicker,
  title,
  note,
}: {
  kicker: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="phase-head">
      <p className="kicker">{kicker}</p>
      <h2 className="display">{title}</h2>
      {note ? <p className="lede">{note}</p> : null}
    </div>
  );
}

function RoutineCard({
  routine,
  state,
  busy,
  onStart,
}: {
  routine: Routine;
  state: AppState;
  busy: boolean;
  onStart: (routineId: string, date: string) => Promise<void>;
}) {
  const session = sessionOnDate(state.sessions, routine.id, state.today);
  const recommendation =
    routine.slug === "scapula-neck" || routine.phase === 2
      ? scapulaRecommendation(state, routine)
      : session?.completed
        ? { label: "Completed today", ready: false }
        : {
            label:
              routine.slug === GOATA_SLUG
                ? "Daily · about 2–3 minutes"
                : "Daily · about 10 minutes",
            ready: true,
          };
  const doneSets = session?.items.filter((item) => item.completed).length ?? 0;
  const totalSets = session?.items.length ?? 0;

  return (
    <section className="glass routine">
      <div className="routine-media">
        <Image src={routineImage(routine.slug)} alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="media-copy">
          <p className="kicker">
            {routine.slug === GOATA_SLUG
              ? "Daily GOATA"
              : routine.phase === 2
                ? "Phase 2"
                : routine.phase === 1
                  ? "Phase 1"
                  : "Custom"}{" "}
            · {routine.cadence === "daily" ? "Daily" : "2–3× / week"} ·{" "}
            {routine.slug === GOATA_SLUG ? "2–3" : routine.durationMin} min
          </p>
          <h2 className="display" style={{ margin: "8px 0 0", fontSize: "2.15rem", lineHeight: 0.95 }}>
            {routine.name}
          </h2>
        </div>
      </div>
      <div className="routine-body">
        <p className="lede" style={{ marginTop: 0 }}>
          {routine.description}
        </p>
        <p style={{ margin: "12px 0 0", fontWeight: 600 }}>{recommendation.label}</p>
        {session && !session.completed ? (
          <p className="lede" style={{ marginTop: 6 }}>
            In progress · {doneSets}/{totalSets} sets checked
          </p>
        ) : null}
        <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0" }}>
          {routine.exercises
            .filter((exercise) => !exercise.archived)
            .map((exercise) => (
              <li key={exercise.id} className="exercise-row">
                <span>{exercise.name}</span>
                <span>{prescriptionLabel(exercise)}</span>
              </li>
            ))}
        </ul>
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
    <section className="glass" style={{ padding: 18, marginTop: 18 }}>
      <p className="kicker">Daily signal</p>
      <h2 className="display" style={{ margin: "8px 0 0", fontSize: "2rem" }}>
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

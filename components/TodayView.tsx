"use client";

import Image from "next/image";
import { useState } from "react";
import { formatLongDate } from "@/lib/dates";
import {
  aptStreak,
  latestCheckin,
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
};

function routineImage(slug: string) {
  if (slug === "scapula-neck") return "/images/scapula-wall.jpg";
  if (slug === "daily-apt") return "/images/apt-floor.jpg";
  return "/images/runner-studio.jpg";
}

export function TodayView({ state, busy, onStart, onCheckin, onRest }: Props) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const apt = routines.find((routine) => routine.slug === "daily-apt") ?? routines[0];
  const weekly = weeklyCompletion(state, routines);
  const streak = aptStreak(state, apt?.id);
  const restToday = state.restDays.some((day) => day.date === state.today);
  const checkin = latestCheckin(state.checkins, state.today);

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

      {routines.map((routine) => (
        <RoutineCard
          key={routine.id}
          routine={routine}
          state={state}
          busy={busy}
          onStart={onStart}
        />
      ))}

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
    routine.slug === "scapula-neck"
      ? scapulaRecommendation(state, routine)
      : session?.completed
        ? { label: "Completed today", ready: false }
        : { label: "Daily · about 10 minutes", ready: true };
  const doneSets = session?.items.filter((item) => item.completed).length ?? 0;
  const totalSets = session?.items.length ?? 0;

  return (
    <section className="glass routine">
      <div className="routine-media">
        <Image src={routineImage(routine.slug)} alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="media-copy">
          <p className="kicker">
            {routine.cadence === "daily" ? "Daily" : "2–3× / week"} · {routine.durationMin} min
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
                <span>
                  {exercise.unit === "habit"
                    ? "habit"
                    : `${exercise.sets} × ${exercise.reps}`}
                </span>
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

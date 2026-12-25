"use client";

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

export function TodayView({ state, busy, onStart, onCheckin, onRest }: Props) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const apt = routines.find((routine) => routine.slug === "daily-apt") ?? routines[0];
  const weekly = weeklyCompletion(state, routines);
  const streak = aptStreak(state, apt?.id);
  const restToday = state.restDays.some((day) => day.date === state.today);
  const checkin = latestCheckin(state.checkins, state.today);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm uppercase tracking-[0.18em] text-[var(--muted)]">
          {formatLongDate(state.today)}
        </p>
        <h1 className="display mt-1 text-4xl leading-none">Stay mid-range.</h1>
        <p className="mt-3 max-w-xl text-[var(--muted)]">
          Soft knees, quiet ribs, pelvis stacked. Stop any drill that tingles, pops, or
          makes a joint feel loose.
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <Stat label="Streak" value={`${streak}d`} />
        <Stat label="This week" value={`${weekly.rate}%`} />
        <Stat
          label="Scapula"
          value={`${weekly.scapulaDone}/${weekly.scapulaTarget}`}
        />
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

      <section className="card p-5">
        <h2 className="display text-2xl">Rest day</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Recovery counts. Mark today if you are skipping loaded work on purpose.
        </p>
        <button
          type="button"
          disabled={busy || restToday}
          onClick={() => void onRest()}
          className="touch mt-4 w-full rounded-2xl border border-[var(--line)] bg-white px-4 font-medium disabled:opacity-60"
        >
          {restToday ? "Rest day logged" : "Log today as rest"}
        </button>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-3 py-4 text-center">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="display mt-1 text-2xl">{value}</p>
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
    <section className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--sage)]">
            {routine.cadence === "daily" ? "Daily" : "2–3× / week"}
          </p>
          <h2 className="display mt-1 text-2xl leading-tight">{routine.name}</h2>
        </div>
        <span className="rounded-full bg-[var(--sage-soft)] px-3 py-1 text-xs font-medium text-[var(--sage-2)]">
          {routine.durationMin} min
        </span>
      </div>
      <p className="mt-3 text-sm text-[var(--muted)]">{routine.description}</p>
      <p className="mt-3 text-sm font-medium">{recommendation.label}</p>
      {session && !session.completed ? (
        <p className="mt-1 text-sm text-[var(--muted)]">
          In progress · {doneSets}/{totalSets} sets checked
        </p>
      ) : null}
      <ul className="mt-4 space-y-2">
        {routine.exercises
          .filter((exercise) => !exercise.archived)
          .map((exercise) => (
            <li
              key={exercise.id}
              className="flex items-center justify-between rounded-2xl bg-[var(--paper)] px-3 py-3 text-sm"
            >
              <span>{exercise.name}</span>
              <span className="text-[var(--muted)]">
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
        className="touch mt-4 w-full rounded-2xl bg-[var(--sage)] px-4 font-medium text-white disabled:opacity-60"
      >
        {session?.completed
          ? "Review today’s session"
          : session
            ? "Continue session"
            : "Start session"}
      </button>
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
    <section className="card p-5">
      <h2 className="display text-2xl">Symptom & posture check-in</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">
        1 is quiet and easy. 5 is loud. Awareness is the exception: 5 means you kept
        catching a forward pelvis and resetting it.
      </p>
      <ScoreRow
        label="Low-back tightness"
        value={lowBack}
        onChange={setLowBack}
      />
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
      <label className="mt-4 block text-sm font-medium">
        Notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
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
        className="touch mt-4 w-full rounded-2xl bg-[var(--ink)] px-4 font-medium text-white disabled:opacity-60"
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
    <fieldset className="mt-4">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 grid grid-cols-5 gap-2">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            onClick={() => onChange(score)}
            className={`touch rounded-2xl text-sm font-medium ${
              value === score
                ? "bg-[var(--sage)] text-white"
                : "border border-[var(--line)] bg-white"
            }`}
          >
            {score}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

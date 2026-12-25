"use client";

import { useMemo, useState } from "react";
import { formatShortDate } from "@/lib/dates";
import { aptStreak, blockProgress, weeklyCompletion } from "@/lib/stats";
import type { AppState } from "@/lib/types";

export function ProgressView({ state }: { state: AppState }) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const streak = aptStreak(state, apt?.id);
  const weekly = weeklyCompletion(state, routines);
  const block = blockProgress(state, routines);
  const exercises = routines.flatMap((routine) =>
    routine.exercises
      .filter((exercise) => !exercise.archived)
      .map((exercise) => ({ ...exercise, routineName: routine.name })),
  );
  const [exerciseId, setExerciseId] = useState(exercises[0]?.id ?? "");
  const history = useMemo(() => {
    return state.sessions
      .filter((session) => session.items.some((item) => item.exerciseId === exerciseId))
      .map((session) => {
        const items = session.items.filter((item) => item.exerciseId === exerciseId);
        return {
          date: session.date,
          completed: items.filter((item) => item.completed).length,
          total: items.length,
          notes: session.exerciseNotes[exerciseId] ?? "",
          safety: session.safety,
        };
      });
  }, [state.sessions, exerciseId]);

  const chartPoints = [...state.checkins].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <header>
        <h1 className="display text-4xl">Progress</h1>
        <p className="mt-2 text-[var(--muted)]">
          Consistency first. Symptoms should trend quieter as the pelvis and neck stay
          mid-range.
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <Metric label="Streak" value={`${streak}d`} />
        <Metric label="Week" value={`${weekly.rate}%`} />
        <Metric label="Block" value={`W${block.week}`} />
      </section>

      <section className="card p-5">
        <h2 className="display text-2xl">6-week block</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {formatShortDate(block.start)} – {formatShortDate(block.end)} · day {block.dayInBlock}{" "}
          of 42. Target: daily APT plus scapula work 2–3× a week.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Metric label="APT sessions" value={`${block.aptDone}/${block.aptTarget}`} />
          <Metric
            label="Scapula sessions"
            value={`${block.scapulaDone}/${block.scapulaMin}–${block.scapulaMax}`}
          />
        </div>
        <div className="mt-4 space-y-2">
          {block.weeks.map((week) => (
            <div
              key={week.week}
              className="flex items-center justify-between rounded-2xl bg-[var(--paper)] px-3 py-3 text-sm"
            >
              <span>Week {week.week}</span>
              <span className="text-[var(--muted)]">
                APT {week.aptCount}/7 · Scapula {week.scapulaCount}/3
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <h2 className="display text-2xl">Symptom & posture trend</h2>
        {chartPoints.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Save a check-in on Today to start the graph.
          </p>
        ) : (
          <TrendChart points={chartPoints} />
        )}
      </section>

      <section className="card p-5">
        <h2 className="display text-2xl">Exercise history</h2>
        <label className="mt-3 block text-sm font-medium">
          Exercise
          <select
            value={exerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
          >
            {exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-4 space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No sessions logged for this drill yet.</p>
          ) : (
            history.map((row) => (
              <div key={row.date} className="rounded-2xl bg-[var(--paper)] px-3 py-3">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{formatShortDate(row.date)}</span>
                  <span className="text-[var(--muted)]">
                    {row.completed}/{row.total} sets
                  </span>
                </div>
                {row.notes ? <p className="mt-1 text-sm">{row.notes}</p> : null}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="card px-3 py-4 text-center">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</p>
      <p className="display mt-1 text-2xl">{value}</p>
    </div>
  );
}

function TrendChart({
  points,
}: {
  points: AppState["checkins"];
}) {
  const width = 320;
  const height = 160;
  const pad = 16;
  const series = [
    { key: "lowBack" as const, color: "#2b6754", label: "Low back" },
    { key: "neckNerve" as const, color: "#b8613a", label: "Neck nerve" },
    { key: "aptAwareness" as const, color: "#a67c2d", label: "APT awareness" },
  ];

  function x(index: number) {
    if (points.length === 1) return width / 2;
    return pad + (index * (width - pad * 2)) / (points.length - 1);
  }
  function y(value: number) {
    return height - pad - ((value - 1) / 4) * (height - pad * 2);
  }

  return (
    <div className="mt-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full">
        {[1, 2, 3, 4, 5].map((score) => (
          <line
            key={score}
            x1={pad}
            x2={width - pad}
            y1={y(score)}
            y2={y(score)}
            stroke="#ddd4c4"
            strokeWidth="1"
          />
        ))}
        {series.map((item) => (
          <g key={item.key}>
            <polyline
              fill="none"
              stroke={item.color}
              strokeWidth="2.5"
              points={points
                .map((point, index) => `${x(index)},${y(point[item.key])}`)
                .join(" ")}
            />
            {points.map((point, index) => (
              <circle
                key={`${item.key}-${point.date}`}
                cx={x(index)}
                cy={y(point[item.key])}
                r="3.5"
                fill={item.color}
              />
            ))}
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: item.color }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

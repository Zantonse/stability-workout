"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { formatShortDate } from "@/lib/dates";
import { aptStreak, blockProgress, formatDelta, milestoneDeltas, weeklyCompletion } from "@/lib/stats";
import type { AppState } from "@/lib/types";
import { MilestonesSection } from "./MilestonesSection";

export function ProgressView({
  state,
  busy,
  onSaveMilestone,
}: {
  state: AppState;
  busy: boolean;
  onSaveMilestone: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const routines = state.routines.filter((routine) => !routine.archived);
  const apt = routines.find((routine) => routine.slug === "daily-apt");
  const streak = aptStreak(state, apt?.id);
  const weekly = weeklyCompletion(state, routines);
  const block = blockProgress(state, routines);
  const strength = routines.find((routine) => routine.slug === "structural-strength");
  const strengthDone = strength
    ? state.sessions.filter(
        (session) =>
          session.completed &&
          session.routineId === strength.id &&
          session.date >= weekly.weekStart &&
          session.date <= state.today,
      ).length
    : 0;
  const goata = routines.find((routine) => routine.slug === "daily-goata");
  const goataDone = goata
    ? state.sessions.filter(
        (session) =>
          session.completed &&
          session.routineId === goata.id &&
          session.date >= weekly.weekStart &&
          session.date <= state.today,
      ).length
    : 0;
  const airplane = routines.find((routine) => routine.slug === "apt-airplane");
  const airplaneDone = airplane
    ? state.sessions.filter(
        (session) =>
          session.completed &&
          session.routineId === airplane.id &&
          session.date >= weekly.weekStart &&
          session.date <= state.today,
      ).length
    : 0;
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
  const milestoneTrend = milestoneDeltas(state.milestones ?? []);

  return (
    <div>
      <section className="page-hero">
        <Image src="/images/hero-studio.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">Block {block.week}</p>
          <h1 className="display">Progress</h1>
        </div>
      </section>
      <p className="lede" style={{ marginBottom: 16 }}>
        Consistency first. Symptoms should trend quieter as the pelvis and neck stay
        mid-range.
      </p>

      <section className="stat-row">
        <div className="glass stat">
          <span>Streak</span>
          <strong>{streak}d</strong>
        </div>
        <div className="glass stat">
          <span>Week</span>
          <strong>{weekly.rate}%</strong>
        </div>
        <div className="glass stat">
          <span>Block</span>
          <strong>W{block.week}</strong>
        </div>
      </section>

      <section className="glass" style={{ padding: 18 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          6-week block
        </h2>
        <p className="lede">
          {formatShortDate(block.start)} – {formatShortDate(block.end)} · day {block.dayInBlock}{" "}
          of 42. Target: daily APT plus scapula work 2–3× a week.
        </p>
        <div className="stat-row" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 14 }}>
          <div className="glass stat">
            <span>APT sessions</span>
            <strong>
              {block.aptDone}/{block.aptTarget}
            </strong>
          </div>
          <div className="glass stat">
            <span>Scapula sessions</span>
            <strong>
              {block.scapulaDone}/{block.scapulaMin}–{block.scapulaMax}
            </strong>
          </div>
        </div>
        <p className="lede tabular">
          Phase 2 this week · {strengthDone}/{strength?.weeklyTarget ?? 3}
        </p>
        <p className="lede tabular">
          GOATA Recode this week · {goataDone}/{goata?.weeklyTarget ?? 7}
        </p>
        <p className="lede tabular">
          APT Airplane this week · {airplaneDone}
        </p>
        <div style={{ display: "grid", gap: 8 }}>
          {block.weeks.map((week) => (
            <div
              key={week.week}
              className="tabular"
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                padding: "12px 4px",
                borderTop: "1px solid var(--line)",
                fontSize: 14,
              }}
            >
              <span>Week {week.week}</span>
              <span style={{ color: "var(--muted)" }}>
                APT {week.aptCount}/7 · Scapula {week.scapulaCount}/3
              </span>
            </div>
          ))}
        </div>
      </section>

      {milestoneTrend ? (
        <p className="milestone-delta tabular" style={{ marginTop: 16 }}>
          Milestone trend · balance L {formatDelta(milestoneTrend.balanceLeft, "s")} · R{" "}
          {formatDelta(milestoneTrend.balanceRight, "s")}
        </p>
      ) : null}

      <MilestonesSection state={state} busy={busy} onSave={onSaveMilestone} />

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Symptom & posture trend
        </h2>
        {chartPoints.length === 0 ? (
          <p className="lede">Save a check-in on Today to start the graph.</p>
        ) : (
          <TrendChart points={chartPoints} />
        )}
      </section>

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Exercise history
        </h2>
        <label style={{ display: "block", marginTop: 12, fontSize: 14, fontWeight: 600 }}>
          Exercise
          <select
            value={exerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
            className="select"
          >
            {exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
        </label>
        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          {history.length === 0 ? (
            <p className="lede">No sessions logged for this drill yet.</p>
          ) : (
            history.map((row) => (
              <div
                key={row.date}
                style={{
                  padding: "12px 0",
                  borderTop: "1px solid var(--line)",
                }}
              >
                <div className="tabular" style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
                  <span style={{ fontWeight: 600 }}>{formatShortDate(row.date)}</span>
                  <span style={{ color: "var(--muted)" }}>
                    {row.completed}/{row.total} sets
                  </span>
                </div>
                {row.notes ? <p className="lede" style={{ marginTop: 6 }}>{row.notes}</p> : null}
              </div>
            ))
          )}
        </div>
      </section>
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
    { key: "lowBack" as const, color: "#3ee0d0", label: "Low back" },
    { key: "neckNerve" as const, color: "#ff7a6e", label: "Neck nerve" },
    { key: "aptAwareness" as const, color: "#7c74ff", label: "APT awareness" },
  ];

  function x(index: number) {
    if (points.length === 1) return width / 2;
    return pad + (index * (width - pad * 2)) / (points.length - 1);
  }
  function y(value: number) {
    return height - pad - ((value - 1) / 4) * (height - pad * 2);
  }

  return (
    <div style={{ marginTop: 14 }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: 176 }}>
        {[1, 2, 3, 4, 5].map((score) => (
          <line
            key={score}
            x1={pad}
            x2={width - pad}
            y1={y(score)}
            y2={y(score)}
            stroke="rgba(255,255,255,0.08)"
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
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 8, fontSize: 12, color: "var(--muted)" }}>
        {series.map((item) => (
          <span key={item.key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: 99,
                background: item.color,
              }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

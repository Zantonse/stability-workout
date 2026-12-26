"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { DrillDiagram } from "@/components/DrillDiagram";
import { AIRPLANE_SLUG, GOATA_SAFETY, GOATA_SLUG } from "@/lib/defaults";
import { unitLabel } from "@/lib/stats";
import type { AppState, Routine, SafetyStatus, Session, SessionItem } from "@/lib/types";

type Props = {
  state: AppState;
  session: Session;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<unknown>;
  onComplete: (payload: Record<string, unknown>) => Promise<void>;
  onSwitch: (routineId: string, date: string) => Promise<void>;
};

function groupSetItems(items: SessionItem[]) {
  const groups: SessionItem[][] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last[0]?.setIndex === item.setIndex) last.push(item);
    else groups.push([item]);
  }
  return groups;
}

function runnerSwitcher(routines: Routine[]) {
  return routines.filter(
    (item) =>
      !item.archived &&
      (item.phase === 1 ||
        item.phase === 2 ||
        item.phase === 3 ||
        item.slug === GOATA_SLUG),
  );
}

function switcherLabel(routine: Routine) {
  if (routine.slug === "daily-apt") return "APT";
  if (routine.slug === "scapula-neck") return "Scapula";
  if (routine.slug === AIRPLANE_SLUG) return "Airplane";
  if (routine.slug === "structural-strength") return "Strength";
  if (routine.slug === GOATA_SLUG) return "GOATA";
  return routine.name;
}

const SAFETY: { id: SafetyStatus; label: string; hint: string }[] = [
  { id: "pain_free", label: "Pain-free", hint: "Stable, quiet joints, no nerve symptoms." },
  {
    id: "mild_tightness",
    label: "Mild tightness",
    hint: "Muscles worked. Keep the range smaller next time if needed.",
  },
  {
    id: "tingling_or_pop",
    label: "Tingling or joint pop",
    hint: "Stop the drill that caused it. Stay out of end range.",
  },
];

export function WorkoutRunner({
  state,
  session,
  busy,
  onClose,
  onSave,
  onComplete,
  onSwitch,
}: Props) {
  const routine = state.routines.find((item) => item.id === session.routineId);
  const [items, setItems] = useState<SessionItem[]>(session.items);
  const [notes, setNotes] = useState(session.notes);
  const [exerciseNotes, setExerciseNotes] = useState(session.exerciseNotes);
  const [openCue, setOpenCue] = useState<string | null>(null);
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [safety, setSafety] = useState<SafetyStatus>(session.safety ?? "pain_free");

  useEffect(() => {
    if (restLeft == null) return;
    const timer = window.setTimeout(() => {
      setRestLeft((value) => {
        if (value == null) return null;
        if (value <= 1) {
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate(40);
          }
          return null;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [restLeft]);

  const grouped = useMemo(() => {
    const map = new Map<string, SessionItem[]>();
    for (const item of items) {
      const list = map.get(item.exerciseId) ?? [];
      list.push(item);
      map.set(item.exerciseId, list);
    }
    const order = new Map(
      (routine?.exercises ?? []).map((exercise, index) => [exercise.id, index]),
    );
    return [...map.entries()]
      .sort((a, b) => (order.get(a[0]) ?? 999) - (order.get(b[0]) ?? 999))
      .map(([exerciseId, exerciseItems]) => [
        exerciseId,
        [...exerciseItems].sort(
          (a, b) => a.setIndex - b.setIndex || a.side.localeCompare(b.side),
        ),
      ] as const);
  }, [items, routine]);

  async function persist(nextItems = items, nextNotes = notes, nextExerciseNotes = exerciseNotes) {
    await onSave({
      sessionId: session.id,
      notes: nextNotes,
      items: nextItems.map((item) => ({
        id: item.id,
        actualReps: item.actualReps,
        holdSeconds: item.holdSeconds,
        completed: item.completed,
        targetReps: item.targetReps,
        loadValue: item.loadValue,
        loadUnit: item.loadUnit,
      })),
      exerciseNotes: nextExerciseNotes,
    });
  }

  function updateItem(id: string, patch: Partial<SessionItem>, startRest = false) {
    const next = items.map((item) => (item.id === id ? { ...item, ...patch } : item));
    setItems(next);
    void persist(next);
    if (startRest) setRestLeft(state.profile.restSeconds);
  }

  const completedCount = items.filter((item) => item.completed).length;
  const hero =
    routine?.slug === "scapula-neck"
      ? "/images/scapula-wall.jpg"
      : routine?.slug === "daily-apt"
        ? "/images/apt-floor.jpg"
        : routine?.slug === AIRPLANE_SLUG
          ? "/images/hero-studio.jpg"
          : routine?.slug === GOATA_SLUG
          ? "/images/progress-still.jpg"
          : "/images/runner-studio.jpg";
  const switcher = runnerSwitcher(state.routines);

  return (
    <div className="runner">
      <div
        className="runner-inner"
        style={{ paddingBottom: restLeft != null ? 210 : 140 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <button
            type="button"
            onClick={onClose}
            className="btn-ghost"
            style={{ width: "auto", minWidth: 96, padding: "0 18px" }}
          >
            Close
          </button>
          <p className="tabular" style={{ margin: 0, alignSelf: "center", color: "var(--muted)" }}>
            {completedCount}/{items.length} sets
          </p>
        </div>

        <section className="page-hero" style={{ marginTop: 16 }}>
          <Image src={hero} alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
          <div className="scrim" />
          <div className="hero-copy">
            <p className="kicker">Session</p>
            <h1 className="display" style={{ fontSize: "clamp(2.1rem, 8vw, 3.2rem)" }}>
              {routine?.name ?? "Session"}
            </h1>
          </div>
        </section>
        {switcher.length > 1 ? (
          <div className="runner-switch" role="tablist" aria-label="Today’s sessions">
            {switcher.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === routine?.id}
                className="runner-switch-btn"
                disabled={busy}
                onClick={() => {
                  if (item.id === routine?.id) return;
                  void persist().then(() => onSwitch(item.id, session.date));
                }}
              >
                {switcherLabel(item)}
              </button>
            ))}
          </div>
        ) : null}
        <p className="lede">
          {routine?.slug === GOATA_SLUG
            ? GOATA_SAFETY
            : "Mid-range only. Soften locked joints. Skip anything that tingles or pops."}
        </p>

        <div style={{ marginTop: 18, display: "grid", gap: 14 }}>
          {grouped.map(([exerciseId, exerciseItems]) => {
            const exercise = routine?.exercises.find((item) => item.id === exerciseId);
            const cue = exercise?.cue ?? "";
            const unit = exerciseItems[0]?.unit ?? "reps";
            return (
              <section key={exerciseId} className="glass" style={{ padding: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18 }}>{exerciseItems[0]?.exerciseName}</h2>
                    <p className="lede" style={{ marginTop: 4 }}>
                      {unit === "hold"
                        ? `${
                            exercise?.repMax &&
                            exercise.holdSeconds &&
                            exercise.repMax !== exercise.holdSeconds
                              ? `${exercise.holdSeconds}–${exercise.repMax}s`
                              : `${exerciseItems[0]?.holdSeconds || exercise?.holdSeconds || 0}s`
                          } hold${exercise?.perSide ? " / side" : ""}`
                        : `${exerciseItems[0]?.targetReps ?? exercise?.reps ?? ""} ${unitLabel(
                            unit,
                            Boolean(exercise?.perSide),
                          )}${
                            exercise?.holdSeconds ? ` · ${exercise.holdSeconds}s hold` : ""
                          }`}
                    </p>
                  </div>
                  {cue ? (
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ width: "auto", minHeight: 48, padding: "0 14px", whiteSpace: "nowrap" }}
                      onClick={() =>
                        setOpenCue((current) =>
                          current === exerciseId ? null : exerciseId,
                        )
                      }
                    >
                      {openCue === exerciseId ? "Hide cue" : "Form cue"}
                    </button>
                  ) : null}
                </div>
                <DrillDiagram name={exerciseItems[0]?.exerciseName ?? ""} />
                {openCue === exerciseId ? (
                  <p
                    style={{
                      margin: "12px 0 0",
                      padding: 12,
                      borderRadius: 16,
                      background: "rgba(255,255,255,0.04)",
                      lineHeight: 1.55,
                      fontSize: 14,
                    }}
                  >
                    {cue}
                  </p>
                ) : null}

                {unit !== "habit" && unit !== "hold" ? (
                  <div
                    style={{
                      marginTop: 14,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ color: "var(--muted)", fontSize: 14 }}>Target</span>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ width: 52, minHeight: 52 }}
                      onClick={() => {
                        const nextReps = Math.max(1, (exerciseItems[0]?.targetReps ?? 1) - 1);
                        const next = items.map((item) =>
                          item.exerciseId === exerciseId
                            ? { ...item, targetReps: nextReps, actualReps: nextReps }
                            : item,
                        );
                        setItems(next);
                        void persist(next);
                      }}
                    >
                      −
                    </button>
                    <span className="tabular" style={{ width: 28, textAlign: "center", fontWeight: 700 }}>
                      {exerciseItems[0]?.targetReps}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ width: 52, minHeight: 52 }}
                      onClick={() => {
                        const nextReps = Math.min(50, (exerciseItems[0]?.targetReps ?? 1) + 1);
                        const next = items.map((item) =>
                          item.exerciseId === exerciseId
                            ? { ...item, targetReps: nextReps, actualReps: nextReps }
                            : item,
                        );
                        setItems(next);
                        void persist(next);
                      }}
                    >
                      +
                    </button>
                    {exercise?.tracksLoad ? (
                      <div className="load-row">
                        <label style={{ color: "var(--muted)", fontSize: 14 }}>
                          Load
                          <input
                            type="number"
                            min={0}
                            max={500}
                            step={0.5}
                            value={exerciseItems[0]?.loadValue ?? ""}
                            onChange={(event) => {
                              const raw = event.target.value;
                              const loadValue = raw === "" ? null : Number(raw);
                              const loadUnit = exerciseItems[0]?.loadUnit || exercise.loadUnit;
                              const next = items.map((item) =>
                                item.exerciseId === exerciseId
                                  ? { ...item, loadValue, loadUnit }
                                  : item,
                              );
                              setItems(next);
                              void persist(next);
                            }}
                            className="field"
                            style={{ width: 88, marginLeft: 8, marginTop: 0, padding: "10px 8px" }}
                          />
                        </label>
                        <div className="unit-toggle" role="group" aria-label="Load unit">
                          {(["lb", "kg"] as const).map((unit) => (
                            <button
                              key={unit}
                              type="button"
                              aria-pressed={(exerciseItems[0]?.loadUnit || exercise.loadUnit) === unit}
                              onClick={() => {
                                const next = items.map((item) =>
                                  item.exerciseId === exerciseId
                                    ? { ...item, loadUnit: unit }
                                    : item,
                                );
                                setItems(next);
                                void persist(next);
                              }}
                            >
                              {unit}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                    {exercise?.holdSeconds ? (
                      <label style={{ marginLeft: "auto", color: "var(--muted)", fontSize: 14 }}>
                        Hold
                        <input
                          type="number"
                          min={0}
                          max={60}
                          value={exerciseItems[0]?.holdSeconds ?? 0}
                          onChange={(event) => {
                            const holdSeconds = Number(event.target.value);
                            const next = items.map((item) =>
                              item.exerciseId === exerciseId
                                ? { ...item, holdSeconds }
                                : item,
                            );
                            setItems(next);
                            void persist(next);
                          }}
                          className="field"
                          style={{ width: 72, marginLeft: 8, marginTop: 0, padding: "10px 8px" }}
                        />
                      </label>
                    ) : null}
                  </div>
                ) : null}

                {unit === "hold" ? (
                  <div
                    style={{
                      marginTop: 14,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <label style={{ color: "var(--muted)", fontSize: 14 }}>
                      Hold
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={exerciseItems[0]?.holdSeconds ?? 0}
                        onChange={(event) => {
                          const holdSeconds = Number(event.target.value);
                          const next = items.map((item) =>
                            item.exerciseId === exerciseId
                              ? { ...item, holdSeconds }
                              : item,
                          );
                          setItems(next);
                          void persist(next);
                        }}
                        className="field"
                        style={{ width: 72, marginLeft: 8, marginTop: 0, padding: "10px 8px" }}
                      />
                    </label>
                    <span style={{ color: "var(--muted)", fontSize: 14 }}>seconds / side</span>
                  </div>
                ) : null}

                <div className="set-pills">
                  {groupSetItems(exerciseItems).map((group) => {
                    const buttons = group.map((item) => {
                      const label =
                        unit === "habit"
                          ? "Mark done"
                          : `Set ${item.setIndex + 1}${
                              item.side === "left"
                                ? " L"
                                : item.side === "right"
                                  ? " R"
                                  : ""
                            }`;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className="set-pill"
                          data-done={item.completed ? "true" : "false"}
                          aria-pressed={item.completed}
                          aria-label={
                            item.side ? `${label}, ${item.side} side` : label
                          }
                          onClick={() =>
                            updateItem(
                              item.id,
                              { completed: !item.completed },
                              !item.completed && unit !== "habit",
                            )
                          }
                        >
                          <span>{label}</span>
                          <span className="set-pill-check" aria-hidden="true">
                            {item.completed ? "✓" : ""}
                          </span>
                        </button>
                      );
                    });
                    if (group.length === 1) return buttons[0];
                    return (
                      <div key={group[0]?.setIndex} className="set-pair">
                        {buttons}
                      </div>
                    );
                  })}
                </div>

                <label style={{ display: "block", marginTop: 12, fontSize: 14 }}>
                  Exercise notes
                  <input
                    value={exerciseNotes[exerciseId] ?? ""}
                    onChange={(event) =>
                      setExerciseNotes((current) => ({
                        ...current,
                        [exerciseId]: event.target.value,
                      }))
                    }
                    onBlur={() => void persist()}
                    className="field"
                    placeholder="How it felt, range, or a cue that helped"
                  />
                </label>
              </section>
            );
          })}
        </div>

        <label style={{ display: "block", marginTop: 16, fontSize: 14, fontWeight: 600 }}>
          Session notes
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            onBlur={() => void persist()}
            rows={3}
            className="area"
          />
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={() => setFinishing(true)}
          className="btn-ink"
          style={{ marginTop: 18 }}
        >
          Finish session
        </button>
      </div>

      {restLeft != null ? (
        <div
          className="rest-dock"
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 50,
            padding: "16px 16px calc(16px + var(--safe-bottom))",
          }}
        >
          <div style={{ width: "min(760px, 100%)", margin: "0 auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", marginBottom: 12 }}>
              <p className="kicker">Rest</p>
              <p className="display tabular" style={{ margin: 0, fontSize: "2.6rem", lineHeight: 1 }}>
                {restLeft}s
              </p>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRestLeft((value) => Math.max(0, (value ?? 0) - 15))}
              >
                −15s
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRestLeft((value) => (value ?? 0) + 15)}
              >
                +15s
              </button>
              <button type="button" className="btn-primary" onClick={() => setRestLeft(null)}>
                Skip
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {finishing ? (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 50,
            display: "flex",
            alignItems: "flex-end",
            background: "rgba(0,0,0,0.55)",
            padding: "16px 16px calc(16px + var(--safe-bottom))",
          }}
        >
          <div className="glass" style={{ width: "100%", maxWidth: 440, margin: "0 auto", padding: 18 }}>
            <h2 className="display" style={{ margin: 0, fontSize: "2rem" }}>
              Safety & symptom check
            </h2>
            <p className="lede">
              How did the joints and nerves feel? If anything tingled or popped, stop that
              drill and keep the next session smaller.
            </p>
            <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
              {SAFETY.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSafety(option.id)}
                  className="set-toggle"
                  data-done={safety === option.id ? "true" : "false"}
                  style={{ minHeight: 72, alignItems: "flex-start", paddingTop: 14, paddingBottom: 14, flexDirection: "column" }}
                >
                  <span>{option.label}</span>
                  <span style={{ fontWeight: 400, opacity: 0.82, fontSize: 13 }}>{option.hint}</span>
                </button>
              ))}
            </div>
            {safety === "tingling_or_pop" ? (
              <p className="banner banner-error" style={{ marginTop: 12, marginBottom: 0 }}>
                Stop any drill that caused tingling or a joint pop. Next time, shrink the
                range and keep a micro-bend in the joint.
              </p>
            ) : null}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
              <button type="button" className="btn-ghost" onClick={() => setFinishing(false)}>
                Back
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-primary"
                onClick={() =>
                  void persist().then(() =>
                    onComplete({ sessionId: session.id, safety, notes }),
                  )
                }
              >
                Save session
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { DrillDiagram } from "@/components/DrillDiagram";
import {
  AIRPLANE_GOATA_DRILLS,
  AIRPLANE_SLUG,
  drillBenefit,
  GOATA_SAFETY,
  GOATA_SLUG,
} from "@/lib/defaults";
import { aptStreak, lastDrillMemory, unitLabel } from "@/lib/stats";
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

function airplaneGroupLabel(slug: string | undefined, name: string | undefined) {
  if (slug !== AIRPLANE_SLUG || !name) return null;
  if (AIRPLANE_GOATA_DRILLS.includes(name as (typeof AIRPLANE_GOATA_DRILLS)[number])) {
    return "GOATA airplane";
  }
  if (
    name === "Seated Soft-Knee Quad Set" ||
    name === "Seated Heel-Raise Calf Press" ||
    name === "Seated Outward Knee Press"
  ) {
    return "Knee and leg isometrics";
  }
  return null;
}

function HoldStepper({
  value,
  suffix,
  onChange,
}: {
  value: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  const step = value >= 10 || value % 5 === 0 ? 5 : 1;
  return (
    <div className="hold-stepper">
      <span>Hold</span>
      <button
        type="button"
        className="btn-ghost"
        aria-label={`Decrease hold by ${step} seconds`}
        onClick={() => onChange(Math.max(0, value - step))}
      >
        −
      </button>
      <strong className="tabular">{value}s</strong>
      <button
        type="button"
        className="btn-ghost"
        aria-label={`Increase hold by ${step} seconds`}
        onClick={() => onChange(Math.min(90, value + step))}
      >
        +
      </button>
      <span>{suffix}</span>
    </div>
  );
}

function groupSetItems(items: SessionItem[]) {
  const groups: SessionItem[][] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last[0]?.setIndex === item.setIndex) last.push(item);
    else groups.push([item]);
  }
  return groups;
}

const SWITCHER_ORDER = ["daily-apt", "scapula-neck", AIRPLANE_SLUG, "structural-strength", GOATA_SLUG];

function runnerSwitcher(routines: Routine[]) {
  return routines
    .filter(
      (item) =>
        !item.archived &&
        (item.phase === 1 ||
          item.phase === 2 ||
          item.phase === 3 ||
          item.slug === GOATA_SLUG),
    )
    .sort((a, b) => {
      const ai = SWITCHER_ORDER.indexOf(a.slug);
      const bi = SWITCHER_ORDER.indexOf(b.slug);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
}

function switcherLabel(routine: Routine) {
  if (routine.slug === "daily-apt") return "APT";
  if (routine.slug === "scapula-neck") return "Scapula";
  if (routine.slug === AIRPLANE_SLUG) return "Airplane";
  if (routine.slug === "structural-strength") return "Strength";
  if (routine.slug === GOATA_SLUG) return "GOATA";
  return routine.name;
}

function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Vibration is optional and missing in some browsers.
  }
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
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const [exerciseId, note] of Object.entries(session.exerciseNotes)) {
      if (note.trim()) initial[exerciseId] = true;
    }
    return initial;
  });
  const [activeDrill, setActiveDrill] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [restLeft, setRestLeft] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [safety, setSafety] = useState<SafetyStatus | null>(session.safety);
  const [sessionNotesOpen, setSessionNotesOpen] = useState(Boolean(session.notes.trim()));
  const drillRefs = useRef<Record<string, HTMLElement | null>>({});
  const switcherRef = useRef<HTMLDivElement | null>(null);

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
    if (patch.completed) haptic(10);
    if (startRest) setRestLeft(state.profile.restSeconds);
  }

  const completedCount = items.filter((item) => item.completed).length;
  const onLastDrill = activeDrill >= Math.max(grouped.length - 1, 0);

  function goNextDrill() {
    const nextIndex = activeDrill + 1;
    if (nextIndex >= grouped.length) {
      setFinishing(true);
      return;
    }
    setActiveDrill(nextIndex);
  }

  function goPrevDrill() {
    setActiveDrill((index) => Math.max(0, index - 1));
  }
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

  useEffect(() => {
    const selected = switcherRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    selected?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [routine?.id]);

  const activeExerciseId = grouped[activeDrill]?.[0];

  useEffect(() => {
    if (showAll || finishing || summaryOpen || !activeExerciseId) return;
    const card = drillRefs.current[activeExerciseId];
    const dock = document.querySelector(".runner-dock");
    const runner = card?.closest(".runner");
    if (!card || !dock || !runner) return;
    card.scrollIntoView({ block: "nearest", behavior: "auto" });
    const overflow = card.getBoundingClientRect().bottom - dock.getBoundingClientRect().top + 12;
    if (overflow > 0) runner.scrollBy({ top: overflow, behavior: "auto" });
  }, [activeDrill, activeExerciseId, showAll, finishing, summaryOpen, restLeft]);

  return (
    <div className="runner">
      <div
        className="runner-inner"
        style={{ paddingBottom: restLeft != null ? 220 : 168 }}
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
          <div ref={switcherRef} className="runner-switch" role="tablist" aria-label="Today’s sessions">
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

        <div className="runner-guide">
          <p className="runner-step">
            Drill {Math.min(activeDrill + 1, grouped.length)} of {grouped.length}
          </p>
          <button
            type="button"
            className="runner-all-toggle"
            aria-pressed={showAll}
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? "One drill" : "All drills"}
          </button>
        </div>
        {!showAll ? (
          <div className="runner-dots" role="tablist" aria-label="Drill steps">
            {grouped.map(([exerciseId], index) => (
              <button
                key={exerciseId}
                type="button"
                role="tab"
                aria-selected={index === activeDrill}
                aria-label={`Drill ${index + 1}`}
                className="runner-dot"
                onClick={() => setActiveDrill(index)}
              />
            ))}
          </div>
        ) : null}

        <div style={{ marginTop: 14, display: "grid", gap: 14 }}>
          {grouped.map(([exerciseId, exerciseItems], drillIndex) => {
            if (!showAll && drillIndex !== activeDrill) return null;
            const exercise = routine?.exercises.find((item) => item.id === exerciseId);
            const cue = exercise?.cue ?? "";
            const benefit = drillBenefit(exercise?.name ?? exerciseItems[0]?.exerciseName);
            const unit = exerciseItems[0]?.unit ?? "reps";
            const noteOpen = Boolean(openNotes[exerciseId]);
            const memory = lastDrillMemory(state, exerciseId, session.id);
            return (
              <section
                key={exerciseId}
                ref={(node) => {
                  drillRefs.current[exerciseId] = node;
                }}
                className="glass runner-drill"
                style={{ padding: 16 }}
              >
                <div className="runner-drill-head">
                  <div>
                    {airplaneGroupLabel(routine?.slug, exerciseItems[0]?.exerciseName) ? (
                      <p className="kicker runner-group-label">
                        {airplaneGroupLabel(routine?.slug, exerciseItems[0]?.exerciseName)}
                      </p>
                    ) : null}
                    <div className="runner-title-row">
                      <h2>{exerciseItems[0]?.exerciseName}</h2>
                      {cue || benefit ? (
                        <button
                          type="button"
                          className="cue-pill"
                          aria-expanded={openCue === exerciseId}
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
                    {memory ? <p className="runner-memory">{memory}</p> : null}
                  </div>
                </div>
                <DrillDiagram name={exerciseItems[0]?.exerciseName ?? ""} />
                {openCue === exerciseId ? (
                  <div className="runner-cue">
                    {cue ? <p>{cue}</p> : null}
                    {benefit ? (
                      <div className="runner-benefit">
                        <p className="kicker">Why this helps</p>
                        <p>{benefit}</p>
                      </div>
                    ) : null}
                  </div>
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
                      <HoldStepper
                        value={exerciseItems[0]?.holdSeconds ?? 0}
                        suffix="hold"
                        onChange={(holdSeconds) => {
                          const next = items.map((item) =>
                            item.exerciseId === exerciseId ? { ...item, holdSeconds } : item,
                          );
                          setItems(next);
                          void persist(next);
                        }}
                      />
                    ) : null}
                  </div>
                ) : null}

                {unit === "hold" ? (
                  <HoldStepper
                    value={exerciseItems[0]?.holdSeconds ?? 0}
                    suffix={exercise?.perSide ? "seconds / side" : "seconds"}
                    onChange={(holdSeconds) => {
                      const next = items.map((item) =>
                        item.exerciseId === exerciseId ? { ...item, holdSeconds } : item,
                      );
                      setItems(next);
                      void persist(next);
                    }}
                  />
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

                {noteOpen ? (
                  <label className="runner-note">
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
                ) : (
                  <button
                    type="button"
                    className="note-toggle"
                    onClick={() => {
                      setActiveDrill(drillIndex);
                      setOpenNotes((current) => ({ ...current, [exerciseId]: true }));
                    }}
                  >
                    Add note
                  </button>
                )}
              </section>
            );
          })}
        </div>

        {showAll || onLastDrill ? (
          sessionNotesOpen ? (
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
          ) : (
            <button
              type="button"
              className="note-toggle"
              onClick={() => setSessionNotesOpen(true)}
            >
              Add session note
            </button>
          )
        ) : null}

      </div>

      {!finishing && !summaryOpen ? (
        <div className="runner-dock">
          <div className="runner-dock-inner">
            {restLeft != null ? (
              <div className="runner-rest">
                <p className="runner-rest-time tabular" aria-live="polite">
                  Rest {restLeft}s
                </p>
                <div className="runner-rest-actions">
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
                  <button type="button" className="btn-rest-skip" onClick={() => setRestLeft(null)}>
                    Skip
                  </button>
                </div>
              </div>
            ) : null}
            <div className="runner-progress-meta">
              <span>
                {completedCount} / {items.length} sets checked
              </span>
            </div>
            <div
              className="runner-progress"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={items.length}
              aria-valuenow={completedCount}
              aria-label="Sets checked"
            >
              <span
                style={{
                  width: `${items.length === 0 ? 0 : (completedCount / items.length) * 100}%`,
                }}
              />
            </div>
            <div className={`runner-dock-actions${showAll ? " is-single" : ""}`}>
              {!showAll ? (
                <button
                  type="button"
                  className="btn-ghost runner-prev"
                  disabled={activeDrill === 0}
                  onClick={goPrevDrill}
                >
                  Prev
                </button>
              ) : null}
              <button
                type="button"
                className="btn-primary runner-dock-btn"
                disabled={busy}
                onClick={() => {
                  if (showAll || onLastDrill) setFinishing(true);
                  else goNextDrill();
                }}
              >
                {showAll || onLastDrill ? "Finish session" : "Next drill"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {finishing || summaryOpen ? (
        <div className="completion-screen">
          <div className="completion-card glass">
            <div
              className="completion-ring"
              style={{
                background: `conic-gradient(#635bff ${
                  items.length === 0 ? 0 : (completedCount / items.length) * 360
                }deg, rgba(255,255,255,0.08) 0deg)`,
              }}
            >
              <strong>
                {aptStreak(state, state.routines.find((item) => item.slug === "daily-apt")?.id)}d
              </strong>
              <span>streak</span>
            </div>
            <p className="kicker">{summaryOpen ? "Session complete" : "Finish session"}</p>
            <h2 className="display">{summaryOpen ? "Nice work." : "How did it feel?"}</h2>
            <p className="lede">
              {completedCount} of {items.length} sets checked. One tap for pelvis and neck.
            </p>
            <div className="completion-feel">
              {SAFETY.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={busy || summaryOpen}
                  className="set-toggle"
                  data-done={safety === option.id ? "true" : "false"}
                  aria-pressed={safety === option.id}
                  onClick={() => {
                    setSafety(option.id);
                    void persist()
                      .then(() => onComplete({ sessionId: session.id, safety: option.id, notes }))
                      .then(() => {
                        haptic([15, 40, 20]);
                        setSummaryOpen(true);
                      });
                  }}
                >
                  <span>{option.label}</span>
                  <span>{option.hint}</span>
                </button>
              ))}
            </div>
            {safety === "tingling_or_pop" ? (
              <p className="banner banner-error">
                Stop any drill that caused tingling or a joint pop. Next time, shrink the
                range and keep a micro-bend in the joint.
              </p>
            ) : null}
            <button
              type="button"
              className={summaryOpen ? "btn-primary" : "btn-ghost"}
              onClick={() => {
                if (summaryOpen) onClose();
                else setFinishing(false);
              }}
            >
              {summaryOpen ? "Back to Today" : "Back"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

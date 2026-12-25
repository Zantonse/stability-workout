"use client";

import { useEffect, useMemo, useState } from "react";

import { unitLabel } from "@/lib/stats";
import type { AppState, SafetyStatus, Session, SessionItem } from "@/lib/types";

type Props = {
  state: AppState;
  session: Session;
  busy: boolean;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<unknown>;
  onComplete: (payload: Record<string, unknown>) => Promise<void>;
};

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

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-[var(--paper)]">
      <div className={`mx-auto min-h-full w-full max-w-[720px] px-4 pt-5 ${restLeft != null ? "pb-44" : "pb-28"}`}>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="touch rounded-2xl border border-[var(--line)] bg-white px-4"
          >
            Close
          </button>
          <p className="text-sm text-[var(--muted)]">
            {completedCount}/{items.length} sets
          </p>
        </div>
        <h1 className="display mt-4 text-3xl">{routine?.name ?? "Session"}</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Mid-range only. Soften locked joints. Skip anything that tingles or pops.
        </p>

        <div className="mt-5 space-y-4">
          {grouped.map(([exerciseId, exerciseItems]) => {
            const exercise = routine?.exercises.find((item) => item.id === exerciseId);
            const cue = exercise?.cue ?? "";
            const unit = exerciseItems[0]?.unit ?? "reps";
            return (
              <section key={exerciseId} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">
                      {exerciseItems[0]?.exerciseName}
                    </h2>
                    <p className="text-sm text-[var(--muted)]">
                      {unitLabel(unit, Boolean(exercise?.perSide))}
                      {exercise?.holdSeconds
                        ? ` · ${exercise.holdSeconds}s hold`
                        : ""}
                    </p>
                  </div>
                  {cue ? (
                    <button
                      type="button"
                      className="touch shrink-0 whitespace-nowrap rounded-2xl bg-[var(--sage-soft)] px-3 text-sm text-[var(--sage-2)]"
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
                {openCue === exerciseId ? (
                  <p className="mt-3 rounded-2xl bg-[var(--paper)] px-3 py-3 text-sm leading-6">
                    {cue}
                  </p>
                ) : null}

                {unit !== "habit" ? (
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-sm text-[var(--muted)]">Target</span>
                    <button
                      type="button"
                      className="touch w-12 rounded-2xl border border-[var(--line)] bg-white"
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
                    <span className="w-8 text-center font-medium">
                      {exerciseItems[0]?.targetReps}
                    </span>
                    <button
                      type="button"
                      className="touch w-12 rounded-2xl border border-[var(--line)] bg-white"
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
                    {exercise?.holdSeconds ? (
                      <label className="ml-auto text-sm text-[var(--muted)]">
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
                          className="ml-2 w-16 rounded-xl border border-[var(--line)] px-2 py-2"
                        />
                      </label>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-3 space-y-2">
                  {exerciseItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        updateItem(
                          item.id,
                          { completed: !item.completed },
                          !item.completed && unit !== "habit",
                        )
                      }
                      className={`touch flex w-full items-center justify-between rounded-2xl px-4 text-left ${
                        item.completed
                          ? "bg-[var(--sage)] text-white"
                          : "border border-[var(--line)] bg-white"
                      }`}
                    >
                      <span>
                        {unit === "habit"
                          ? "Mark habit done"
                          : `Set ${item.setIndex + 1}${
                              item.side ? ` · ${item.side}` : ""
                            }`}
                      </span>
                      <span>{item.completed ? "Done" : "Tap to check"}</span>
                    </button>
                  ))}
                </div>

                <label className="mt-3 block text-sm">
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
                    className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
                    placeholder="How it felt, range, or a cue that helped"
                  />
                </label>
              </section>
            );
          })}
        </div>

        <label className="mt-4 block text-sm font-medium">
          Session notes
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            onBlur={() => void persist()}
            rows={3}
            className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
          />
        </label>

        <button
          type="button"
          disabled={busy}
          onClick={() => setFinishing(true)}
          className="touch mt-5 w-full rounded-2xl bg-[var(--ink)] px-4 font-medium text-white"
        >
          Finish session
        </button>
      </div>

      {restLeft != null ? (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[var(--line)] bg-[var(--card)] px-4 py-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-[720px]">
            <div className="mb-3 flex items-end justify-between">
              <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
                Rest
              </p>
              <p className="display text-4xl leading-none">{restLeft}s</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                className="touch rounded-2xl border border-[var(--line)]"
                onClick={() => setRestLeft((value) => Math.max(0, (value ?? 0) - 15))}
              >
                −15s
              </button>
              <button
                type="button"
                className="touch rounded-2xl border border-[var(--line)]"
                onClick={() => setRestLeft((value) => (value ?? 0) + 15)}
              >
                +15s
              </button>
              <button
                type="button"
                className="touch rounded-2xl bg-[var(--sage)] text-white"
                onClick={() => setRestLeft(null)}
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {finishing ? (
        <div className="fixed inset-0 z-50 flex items-end bg-black/30 p-4 sm:items-center sm:justify-center">
          <div className="card w-full max-w-md p-5">
            <h2 className="display text-2xl">Safety & symptom check</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              How did the joints and nerves feel? If anything tingled or popped, stop that
              drill and keep the next session smaller.
            </p>
            <div className="mt-4 space-y-2">
              {SAFETY.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSafety(option.id)}
                  className={`w-full rounded-2xl px-4 py-3 text-left ${
                    safety === option.id
                      ? "bg-[var(--sage)] text-white"
                      : "border border-[var(--line)] bg-white"
                  }`}
                >
                  <span className="block font-medium">{option.label}</span>
                  <span
                    className={`mt-1 block text-sm ${
                      safety === option.id ? "text-white/80" : "text-[var(--muted)]"
                    }`}
                  >
                    {option.hint}
                  </span>
                </button>
              ))}
            </div>
            {safety === "tingling_or_pop" ? (
              <p className="mt-3 rounded-2xl bg-[var(--clay-soft)] px-3 py-3 text-sm text-[var(--clay)]">
                Stop any drill that caused tingling or a joint pop. Next time, shrink the
                range and keep a micro-bend in the joint.
              </p>
            ) : null}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="touch rounded-2xl border border-[var(--line)]"
                onClick={() => setFinishing(false)}
              >
                Back
              </button>
              <button
                type="button"
                disabled={busy}
                className="touch rounded-2xl bg-[var(--sage)] text-white"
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

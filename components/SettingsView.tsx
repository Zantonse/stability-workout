"use client";

import { useState } from "react";
import { downloadBackup, postState } from "@/lib/client";
import type { AppState, Exercise, ExerciseUnit, Routine } from "@/lib/types";

type Props = {
  state: AppState;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
  onImported: (state: AppState) => void;
};

export function SettingsView({ state, busy, onSave, onImported }: Props) {
  const [restSeconds, setRestSeconds] = useState(state.profile.restSeconds);
  const [blockStart, setBlockStart] = useState(state.profile.blockStart);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="display text-4xl">Settings</h1>
        <p className="mt-2 text-[var(--muted)]">
          Adjust the plan, keep a backup, and stay inside a pain-free range.
        </p>
      </header>

      <section className="card p-5">
        <h2 className="display text-2xl">Session defaults</h2>
        <label className="mt-4 block text-sm font-medium">
          Rest timer (seconds)
          <input
            type="number"
            min={15}
            max={180}
            value={restSeconds}
            onChange={(event) => setRestSeconds(Number(event.target.value))}
            className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          6-week block start
          <input
            type="date"
            value={blockStart}
            onChange={(event) => setBlockStart(event.target.value)}
            className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
          />
        </label>
        <button
          type="button"
          disabled={busy}
          className="touch mt-4 w-full rounded-2xl bg-[var(--sage)] text-white"
          onClick={() =>
            void onSave({ action: "profile", restSeconds, blockStart }).then(() =>
              setMessage("Defaults saved"),
            )
          }
        >
          Save defaults
        </button>
      </section>

      {state.routines
        .filter((routine) => !routine.archived)
        .map((routine) => (
          <RoutineEditor
            key={routine.id}
            routine={routine}
            busy={busy}
            onSave={onSave}
          />
        ))}

      <NewRoutine busy={busy} onSave={onSave} />

      <section className="card p-5">
        <h2 className="display text-2xl">Backup</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Export a JSON file, or import one to restore this log.
        </p>
        <button
          type="button"
          className="touch mt-4 w-full rounded-2xl border border-[var(--line)] bg-white"
          onClick={() =>
            void downloadBackup()
              .then(() => setMessage("Backup downloaded"))
              .catch((err: unknown) =>
                setMessage(err instanceof Error ? err.message : "Export failed"),
              )
          }
        >
          Export JSON
        </button>
        <label className="touch mt-3 flex w-full items-center justify-center rounded-2xl bg-[var(--ink)] text-white">
          Import JSON
          <input
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void file
                .text()
                .then((text) => JSON.parse(text) as unknown)
                .then((backup) => postState("/api/import", { backup }))
                .then((next) => {
                  onImported(next);
                  setMessage("Backup imported");
                })
                .catch((err: unknown) =>
                  setMessage(err instanceof Error ? err.message : "Import failed"),
                );
            }}
          />
        </label>
        {message ? <p className="mt-3 text-sm text-[var(--sage)]">{message}</p> : null}
      </section>

      <section className="card p-5">
        <h2 className="display text-2xl">Safety notes</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
          <li>Keep a micro-bend in elbows, knees, and hips. Do not lock out.</li>
          <li>Stop any drill that causes tingling, numbness, or a joint pop.</li>
          <li>Skip passive hip-flexor stretching, dead hangs, heavy overhead carries, and prone neck extension.</li>
        </ul>
      </section>
    </div>
  );
}

function RoutineEditor({
  routine,
  busy,
  onSave,
}: {
  routine: Routine;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [name, setName] = useState(routine.name);
  const [description, setDescription] = useState(routine.description);

  return (
    <section className="card p-5">
      <h2 className="display text-2xl">{routine.name}</h2>
      <label className="mt-3 block text-sm font-medium">
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
        />
      </label>
      <label className="mt-3 block text-sm font-medium">
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          className="mt-2 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        className="touch mt-3 w-full rounded-2xl border border-[var(--line)]"
        onClick={() =>
          void onSave({
            action: "routine",
            id: routine.id,
            name,
            description,
            cadence: routine.cadence,
            weeklyTarget: routine.weeklyTarget,
            durationMin: routine.durationMin,
          })
        }
      >
        Save routine
      </button>
      <div className="mt-4 space-y-3">
        {routine.exercises
          .filter((exercise) => !exercise.archived)
          .map((exercise) => (
            <ExerciseEditor
              key={exercise.id}
              exercise={exercise}
              busy={busy}
              onSave={onSave}
            />
          ))}
      </div>
      <NewExercise routineId={routine.id} busy={busy} onSave={onSave} />
    </section>
  );
}

function ExerciseEditor({
  exercise,
  busy,
  onSave,
}: {
  exercise: Exercise;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState(exercise);

  return (
    <div className="rounded-2xl bg-[var(--paper)] p-3">
      <input
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        className="w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2"
      />
      <textarea
        value={draft.cue}
        onChange={(event) => setDraft({ ...draft, cue: event.target.value })}
        rows={3}
        className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
      />
      <div className="mt-2 grid grid-cols-3 gap-2">
        <NumberField
          label="Sets"
          value={draft.sets}
          onChange={(sets) => setDraft({ ...draft, sets })}
        />
        <NumberField
          label="Reps"
          value={draft.reps}
          onChange={(reps) => setDraft({ ...draft, reps })}
        />
        <NumberField
          label="Hold"
          value={draft.holdSeconds}
          onChange={(holdSeconds) => setDraft({ ...draft, holdSeconds })}
        />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy}
          className="touch rounded-2xl bg-[var(--sage)] text-sm text-white"
          onClick={() =>
            void onSave({
              action: "exercise",
              id: draft.id,
              routineId: draft.routineId,
              name: draft.name,
              cue: draft.cue,
              sets: draft.sets,
              reps: draft.reps,
              holdSeconds: draft.holdSeconds,
              unit: draft.unit,
              perSide: draft.perSide,
            })
          }
        >
          Save drill
        </button>
        <button
          type="button"
          disabled={busy}
          className="touch rounded-2xl border border-[var(--line)] text-sm"
          onClick={() => void onSave({ action: "archive-exercise", id: draft.id })}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function NewExercise({
  routineId,
  busy,
  onSave,
}: {
  routineId: string;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const [cue, setCue] = useState("");
  const [unit, setUnit] = useState<ExerciseUnit>("reps");

  return (
    <div className="mt-4 rounded-2xl border border-dashed border-[var(--line)] p-3">
      <p className="text-sm font-medium">Add a drill</p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Exercise name"
        className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2"
      />
      <textarea
        value={cue}
        onChange={(event) => setCue(event.target.value)}
        placeholder="Form cue"
        rows={2}
        className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2 text-sm"
      />
      <select
        value={unit}
        onChange={(event) => setUnit(event.target.value as ExerciseUnit)}
        className="mt-2 w-full rounded-xl border border-[var(--line)] bg-white px-3 py-2"
      >
        <option value="reps">Reps</option>
        <option value="breaths">Breaths</option>
        <option value="hold">Hold</option>
        <option value="habit">Habit check</option>
      </select>
      <button
        type="button"
        disabled={busy || !name.trim()}
        className="touch mt-2 w-full rounded-2xl bg-[var(--ink)] text-white disabled:opacity-50"
        onClick={() =>
          void onSave({
            action: "exercise",
            routineId,
            name,
            cue,
            sets: 2,
            reps: 8,
            holdSeconds: 0,
            unit,
            perSide: false,
          }).then(() => {
            setName("");
            setCue("");
          })
        }
      >
        Add drill
      </button>
    </div>
  );
}

function NewRoutine({
  busy,
  onSave,
}: {
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  return (
    <section className="card p-5">
      <h2 className="display text-2xl">Custom routine</h2>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Routine name"
        className="mt-3 w-full rounded-2xl border border-[var(--line)] bg-white px-3 py-3"
      />
      <button
        type="button"
        disabled={busy || !name.trim()}
        className="touch mt-3 w-full rounded-2xl bg-[var(--sage)] text-white disabled:opacity-50"
        onClick={() =>
          void onSave({
            action: "routine",
            name,
            description: "Custom stability work",
            cadence: "weekly",
            weeklyTarget: 2,
            durationMin: 10,
          }).then(() => setName(""))
        }
      >
        Add routine
      </button>
    </section>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="text-xs text-[var(--muted)]">
      {label}
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full rounded-xl border border-[var(--line)] bg-white px-2 py-2 text-sm text-[var(--ink)]"
      />
    </label>
  );
}

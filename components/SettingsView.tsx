"use client";

import Image from "next/image";
import { useState } from "react";
import { downloadBackup, postState } from "@/lib/client";
import type { AppState, Exercise, ExerciseUnit, LoadUnit, Routine } from "@/lib/types";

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
    <div>
      <section className="page-hero">
        <Image src="/images/runner-studio.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">Plan</p>
          <h1 className="display">Settings</h1>
        </div>
      </section>
      <p className="lede" style={{ marginBottom: 16 }}>
        Adjust the plan, keep a backup, and stay inside a pain-free range.
      </p>

      <section className="glass" style={{ padding: 18 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Session defaults
        </h2>
        <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
          Rest timer (seconds)
          <input
            type="number"
            min={15}
            max={180}
            value={restSeconds}
            onChange={(event) => setRestSeconds(Number(event.target.value))}
            className="field"
          />
        </label>
        <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
          6-week block start
          <input
            type="date"
            value={blockStart}
            onChange={(event) => setBlockStart(event.target.value)}
            className="field"
          />
        </label>
        <button
          type="button"
          disabled={busy}
          className="btn-primary"
          style={{ marginTop: 16 }}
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

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Backup
        </h2>
        <p className="lede">Export a JSON file, or import one to restore this log.</p>
        <button
          type="button"
          className="btn-ghost"
          style={{ marginTop: 16 }}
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
        <label className="btn-ink" style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
          Import JSON
          <input
            type="file"
            accept="application/json"
            hidden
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
        {message ? <p className="lede" style={{ color: "var(--cyan)" }}>{message}</p> : null}
      </section>

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Safety notes
        </h2>
        <ul className="lede" style={{ paddingLeft: 18 }}>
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
    <section className="glass" style={{ padding: 18, marginTop: 16 }}>
      <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
        {routine.name}
      </h2>
      <label style={{ display: "block", marginTop: 12, fontSize: 14, fontWeight: 600 }}>
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="field"
        />
      </label>
      <label style={{ display: "block", marginTop: 12, fontSize: 14, fontWeight: 600 }}>
        Description
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
          className="area"
        />
      </label>
      <button
        type="button"
        disabled={busy}
        className="btn-ghost"
        style={{ marginTop: 12 }}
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
      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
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
    <div
      style={{
        padding: 12,
        borderRadius: 18,
        border: "1px solid var(--line)",
        background: "rgba(255,255,255,0.03)",
      }}
    >
      <input
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        className="field"
        style={{ marginTop: 0 }}
      />
      <textarea
        value={draft.cue}
        onChange={(event) => setDraft({ ...draft, cue: event.target.value })}
        rows={3}
        className="area"
      />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 8 }}>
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
      <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10, fontSize: 14 }}>
        <input
          type="checkbox"
          checked={draft.tracksLoad}
          onChange={(event) => setDraft({ ...draft, tracksLoad: event.target.checked })}
        />
        Track load
      </label>
      {draft.tracksLoad ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginTop: 8, alignItems: "end" }}>
          <NumberField
            label="Load"
            value={draft.loadValue ?? 0}
            onChange={(loadValue) => setDraft({ ...draft, loadValue })}
          />
          <select
            value={draft.loadUnit}
            onChange={(event) =>
              setDraft({ ...draft, loadUnit: event.target.value as LoadUnit })
            }
            className="select"
            style={{ width: 88, marginTop: 0 }}
          >
            <option value="lb">lb</option>
            <option value="kg">kg</option>
          </select>
        </div>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
        <button
          type="button"
          disabled={busy}
          className="btn-primary"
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
              tracksLoad: draft.tracksLoad,
              loadValue: draft.tracksLoad ? draft.loadValue : null,
              loadUnit: draft.loadUnit,
              repMax: draft.repMax,
            })
          }
        >
          Save drill
        </button>
        <button
          type="button"
          disabled={busy}
          className="btn-ghost"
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
    <div
      style={{
        marginTop: 14,
        padding: 12,
        borderRadius: 18,
        border: "1px dashed var(--line-strong)",
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>Add a drill</p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Exercise name"
        className="field"
      />
      <textarea
        value={cue}
        onChange={(event) => setCue(event.target.value)}
        placeholder="Form cue"
        rows={2}
        className="area"
      />
      <select
        value={unit}
        onChange={(event) => setUnit(event.target.value as ExerciseUnit)}
        className="select"
      >
        <option value="reps">Reps</option>
        <option value="breaths">Breaths</option>
        <option value="hold">Hold</option>
        <option value="habit">Habit check</option>
      </select>
      <button
        type="button"
        disabled={busy || !name.trim()}
        className="btn-ink"
        style={{ marginTop: 10 }}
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
            tracksLoad: false,
            loadValue: null,
            loadUnit: "lb",
            repMax: null,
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
    <section className="glass" style={{ padding: 18, marginTop: 16 }}>
      <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
        Custom routine
      </h2>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Routine name"
        className="field"
      />
      <button
        type="button"
        disabled={busy || !name.trim()}
        className="btn-primary"
        style={{ marginTop: 12 }}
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
    <label style={{ fontSize: 12, color: "var(--muted)" }}>
      {label}
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="field"
      />
    </label>
  );
}

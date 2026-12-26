"use client";

import Image from "next/image";
import { useState } from "react";
import { PT_CLEARANCE_NOTE } from "@/lib/defaults";
import { formatLongDate, formatShortDate } from "@/lib/dates";
import { homeworkDone } from "@/lib/stats";
import type { AppState, PtHomework, PtVisit } from "@/lib/types";

type Props = {
  state: AppState;
  busy: boolean;
  onBack: () => void;
  onOpenBrief: () => void;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
};

export function PtLogView({ state, busy, onBack, onOpenBrief, onSave }: Props) {
  const homework = state.ptHomework.filter((item) => !item.archived);

  return (
    <div>
      <button
        type="button"
        className="btn-ghost"
        style={{ width: "auto", minWidth: 96, padding: "0 18px", marginBottom: 16 }}
        onClick={onBack}
      >
        Back
      </button>

      <section className="page-hero">
        <Image src="/images/progress-still.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">Clinic</p>
          <h1 className="display">PT Log</h1>
        </div>
      </section>
      <p className="lede" style={{ marginBottom: 12 }}>
        Record each visit, then check off the homework your therapist prescribed.
      </p>
      <p className="banner" style={{ marginBottom: 16 }}>
        {PT_CLEARANCE_NOTE}
      </p>
      <button type="button" className="btn-ghost" style={{ marginBottom: 16 }} onClick={onOpenBrief}>
        Open appointment brief
      </button>

      <VisitForm state={state} busy={busy} onSave={onSave} />

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Visits
        </h2>
        {state.ptVisits.length === 0 ? (
          <p className="lede">No PT visits logged yet.</p>
        ) : (
          <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
            {state.ptVisits.map((visit) => (
              <VisitCard key={visit.id} visit={visit} busy={busy} onSave={onSave} />
            ))}
          </div>
        )}
      </section>

      <section className="glass" style={{ padding: 18, marginTop: 16 }}>
        <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
          Homework
        </h2>
        <p className="lede">
          Check a drill when it is done today. Sets, reps, and holds stay editable.
        </p>
        <div style={{ marginTop: 12, display: "grid", gap: 10 }}>
          {homework.length === 0 ? (
            <p className="lede">Add the drills your therapist prescribed.</p>
          ) : (
            homework.map((item) => (
              <HomeworkCard
                key={item.id}
                item={item}
                done={homeworkDone(state.ptHomeworkChecks, item.id, state.today)}
                busy={busy}
                today={state.today}
                onSave={onSave}
              />
            ))
          )}
        </div>
        <HomeworkForm busy={busy} onSave={onSave} />
      </section>
    </div>
  );
}

function VisitForm({
  state,
  busy,
  onSave,
}: {
  state: AppState;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [date, setDate] = useState(state.today);
  const [provider, setProvider] = useState("");
  const [focus, setFocus] = useState("");
  const [notes, setNotes] = useState("");
  const [nextVisitDate, setNextVisitDate] = useState("");

  return (
    <section className="glass" style={{ padding: 18 }}>
      <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
        Log a visit
      </h2>
      <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
        Date
        <input
          type="date"
          max={state.today}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="field"
        />
      </label>
      <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
        Provider or clinic
        <input
          value={provider}
          onChange={(event) => setProvider(event.target.value)}
          className="field"
          placeholder="Clinic or therapist name"
        />
      </label>
      <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
        Focus
        <input
          value={focus}
          onChange={(event) => setFocus(event.target.value)}
          className="field"
          placeholder="Hypermobility Eval, Fascial Counterstrain, Cervical/Neck"
        />
      </label>
      <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
        Findings and notes
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={3}
          className="area"
        />
      </label>
      <label style={{ display: "block", marginTop: 14, fontSize: 14, fontWeight: 600 }}>
        Next visit
        <input
          type="date"
          value={nextVisitDate}
          onChange={(event) => setNextVisitDate(event.target.value)}
          className="field"
        />
      </label>
      <button
        type="button"
        disabled={busy || !provider.trim() || !date}
        className="btn-primary"
        style={{ marginTop: 16 }}
        onClick={() =>
          void onSave({
            action: "visit",
            date,
            provider,
            focus,
            notes,
            nextVisitDate,
          }).then(() => {
            setProvider("");
            setFocus("");
            setNotes("");
            setNextVisitDate("");
            setDate(state.today);
          })
        }
      >
        Save visit
      </button>
    </section>
  );
}

function VisitCard({
  visit,
  busy,
  onSave,
}: {
  visit: PtVisit;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(visit.date);
  const [provider, setProvider] = useState(visit.provider);
  const [focus, setFocus] = useState(visit.focus);
  const [notes, setNotes] = useState(visit.notes);
  const [nextVisitDate, setNextVisitDate] = useState(visit.nextVisitDate ?? "");

  if (!editing) {
    return (
      <div
        style={{
          padding: 14,
          borderRadius: 18,
          border: "1px solid var(--line)",
          background: "rgba(255,255,255,0.03)",
        }}
      >
        <p className="kicker">{formatLongDate(visit.date)}</p>
        <p style={{ margin: "8px 0 0", fontWeight: 600 }}>{visit.provider}</p>
        {visit.focus ? <p className="lede">{visit.focus}</p> : null}
        {visit.notes ? <p className="lede">{visit.notes}</p> : null}
        {visit.nextVisitDate ? (
          <p className="lede tabular">Next visit · {formatShortDate(visit.nextVisitDate)}</p>
        ) : null}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
          <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            type="button"
            disabled={busy}
            className="btn-ghost"
            onClick={() => void onSave({ action: "delete-visit", id: visit.id })}
          >
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 18,
        border: "1px solid var(--line)",
        background: "rgba(255,255,255,0.03)",
      }}
    >
      <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="field" style={{ marginTop: 0 }} />
      <input value={provider} onChange={(event) => setProvider(event.target.value)} className="field" />
      <input value={focus} onChange={(event) => setFocus(event.target.value)} className="field" />
      <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="area" />
      <input
        type="date"
        value={nextVisitDate}
        onChange={(event) => setNextVisitDate(event.target.value)}
        className="field"
      />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
        <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy || !provider.trim()}
          className="btn-primary"
          onClick={() =>
            void onSave({
              action: "visit",
              id: visit.id,
              date,
              provider,
              focus,
              notes,
              nextVisitDate,
            }).then(() => setEditing(false))
          }
        >
          Save
        </button>
      </div>
    </div>
  );
}

function HomeworkCard({
  item,
  done,
  busy,
  today,
  onSave,
}: {
  item: PtHomework;
  done: boolean;
  busy: boolean;
  today: string;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [sets, setSets] = useState(item.sets);
  const [reps, setReps] = useState(item.reps);
  const [holdSeconds, setHoldSeconds] = useState(item.holdSeconds);
  const [cue, setCue] = useState(item.cue);

  return (
    <div
      style={{
        padding: 14,
        borderRadius: 18,
        border: "1px solid var(--line)",
        background: "rgba(255,255,255,0.03)",
      }}
    >
      <button
        type="button"
        disabled={busy}
        className="set-toggle"
        data-done={done ? "true" : "false"}
        onClick={() =>
          void onSave({
            action: "check-homework",
            id: item.id,
            date: today,
            completed: !done,
          })
        }
      >
        <span>{item.name}</span>
        <span>{done ? "Done" : "Tap to check"}</span>
      </button>
      <p className="lede tabular">
        {item.sets} × {item.reps}
        {item.holdSeconds ? ` · ${item.holdSeconds}s hold` : ""}
      </p>
      {item.cue ? <p className="lede">{item.cue}</p> : null}
      {editing ? (
        <>
          <input value={name} onChange={(event) => setName(event.target.value)} className="field" />
          <textarea value={cue} onChange={(event) => setCue(event.target.value)} rows={2} className="area" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 8 }}>
            <NumberField label="Sets" value={sets} onChange={setSets} />
            <NumberField label="Reps" value={reps} onChange={setReps} />
            <NumberField label="Hold" value={holdSeconds} onChange={setHoldSeconds} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
            <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !name.trim()}
              className="btn-primary"
              onClick={() =>
                void onSave({
                  action: "homework",
                  id: item.id,
                  name,
                  sets,
                  reps,
                  holdSeconds,
                  cue,
                }).then(() => setEditing(false))
              }
            >
              Save
            </button>
          </div>
        </>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
          <button type="button" className="btn-ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            type="button"
            disabled={busy}
            className="btn-ghost"
            onClick={() => void onSave({ action: "archive-homework", id: item.id })}
          >
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

function HomeworkForm({
  busy,
  onSave,
}: {
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
}) {
  const [name, setName] = useState("");
  const [sets, setSets] = useState(2);
  const [reps, setReps] = useState(8);
  const [holdSeconds, setHoldSeconds] = useState(0);
  const [cue, setCue] = useState("");

  return (
    <div
      style={{
        marginTop: 14,
        padding: 12,
        borderRadius: 18,
        border: "1px dashed var(--line-strong)",
      }}
    >
      <p style={{ margin: 0, fontWeight: 600 }}>Add homework</p>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Drill name"
        className="field"
      />
      <textarea
        value={cue}
        onChange={(event) => setCue(event.target.value)}
        placeholder="Therapist cue or notes"
        rows={2}
        className="area"
      />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginTop: 8 }}>
        <NumberField label="Sets" value={sets} onChange={setSets} />
        <NumberField label="Reps" value={reps} onChange={setReps} />
        <NumberField label="Hold" value={holdSeconds} onChange={setHoldSeconds} />
      </div>
      <button
        type="button"
        disabled={busy || !name.trim()}
        className="btn-ink"
        style={{ marginTop: 10 }}
        onClick={() =>
          void onSave({
            action: "homework",
            name,
            sets,
            reps,
            holdSeconds,
            cue,
          }).then(() => {
            setName("");
            setCue("");
            setSets(2);
            setReps(8);
            setHoldSeconds(0);
          })
        }
      >
        Add homework
      </button>
    </div>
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

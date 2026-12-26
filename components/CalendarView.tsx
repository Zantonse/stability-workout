"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { formatLongDate, monthLabel } from "@/lib/dates";
import type { AppState, Session } from "@/lib/types";

type Props = {
  state: AppState;
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
  onStart: (routineId: string, date: string) => Promise<void>;
  onRest: (date: string) => Promise<unknown>;
  onClearRest: (date: string) => Promise<unknown>;
  onOpenSession: (session: Session) => void;
  onDeleteSession: (sessionId: string) => Promise<unknown>;
  onOpenPt: () => void;
};

export function CalendarView({
  state,
  selectedDate,
  onSelectDate,
  onStart,
  onRest,
  onClearRest,
  onOpenSession,
  onDeleteSession,
  onOpenPt,
}: Props) {
  const initial = selectedDate ?? state.today;
  const [year, setYear] = useState(Number(initial.slice(0, 4)));
  const [month, setMonth] = useState(Number(initial.slice(5, 7)) - 1);

  const cells = useMemo(() => buildMonth(year, month), [year, month]);
  const selected = selectedDate ?? state.today;
  const future = selected > state.today;

  function shift(delta: number) {
    const next = new Date(Date.UTC(year, month + delta, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth());
  }

  return (
    <div>
      <section className="page-hero">
        <Image src="/images/progress-still.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">Archive</p>
          <h1 className="display">History</h1>
        </div>
      </section>
      <p className="lede" style={{ marginBottom: 16 }}>
        Tap a day to review, edit, or log a session. Future dates stay closed.
      </p>

      <section className="glass" style={{ padding: 16 }}>
        <div className="month-nav">
          <button
            type="button"
            className="btn-ghost"
            style={{ width: "auto", minWidth: 84, padding: "0 16px" }}
            onClick={() => shift(-1)}
          >
            Prev
          </button>
          <h2 className="display month-label">
            {monthLabel(year, month)}
          </h2>
          <button
            type="button"
            className="btn-ghost"
            style={{ width: "auto", minWidth: 84, padding: "0 16px" }}
            onClick={() => shift(1)}
          >
            Next
          </button>
        </div>
        <div
          className="cal-grid"
          style={{
            marginTop: 16,
            textAlign: "center",
            fontSize: 11,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="cal-grid" style={{ marginTop: 8 }}>
          {cells.map((cell, index) => {
            if (!cell) return <span key={`empty-${index}`} />;
            const marks = dayMarks(state, cell);
            const disabled = cell > state.today;
            const selectedDay = selected === cell;
            return (
              <button
                key={cell}
                type="button"
                disabled={disabled}
                aria-pressed={selectedDay}
                onClick={() => onSelectDate(cell)}
                className="cal-day"
              >
                <span style={{ display: "block", fontWeight: 600 }}>{Number(cell.slice(8))}</span>
                <span style={{ display: "flex", justifyContent: "center", gap: 3, marginTop: 4 }}>
                  {marks.apt ? <Dot color={selectedDay ? "#fff" : "#3ee0d0"} /> : null}
                  {marks.scapula ? <Dot color={selectedDay ? "#ffd2cd" : "#ff7a6e"} /> : null}
                  {marks.strength ? <Dot color={selectedDay ? "#d9d4ff" : "#7c74ff"} /> : null}
                  {marks.goata ? <Dot color={selectedDay ? "#ffe7b8" : "#f0b45a"} /> : null}
                  {marks.airplane ? <Dot color={selectedDay ? "#d7f6ff" : "#7ec8e3"} /> : null}
                  {marks.pt ? <Dot color={selectedDay ? "#fff" : "#f5f7fb"} /> : null}
                  {marks.rest ? <Dot color={selectedDay ? "#d9d4ff" : "#9aa6bd"} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 14, fontSize: 12, color: "var(--muted)" }}>
          <Legend color="#3ee0d0" label="APT" />
          <Legend color="#ff7a6e" label="Scapula" />
          <Legend color="#7c74ff" label="Strength" />
          <Legend color="#f0b45a" label="GOATA" />
          <Legend color="#7ec8e3" label="Airplane" />
          <Legend color="#f5f7fb" label="PT" />
          <Legend color="#9aa6bd" label="Rest" />
        </div>
        <button type="button" className="btn-ghost" style={{ marginTop: 14 }} onClick={onOpenPt}>
          Open PT Log
        </button>
      </section>

      <DayDetail
        state={state}
        date={selected}
        future={future}
        onStart={onStart}
        onRest={onRest}
        onClearRest={onClearRest}
        onOpenSession={onOpenSession}
        onDeleteSession={onDeleteSession}
      />
    </div>
  );
}

function DayDetail({
  state,
  date,
  future,
  onStart,
  onRest,
  onClearRest,
  onOpenSession,
  onDeleteSession,
}: {
  state: AppState;
  date: string;
  future: boolean;
  onStart: (routineId: string, date: string) => Promise<void>;
  onRest: (date: string) => Promise<unknown>;
  onClearRest: (date: string) => Promise<unknown>;
  onOpenSession: (session: Session) => void;
  onDeleteSession: (sessionId: string) => Promise<unknown>;
}) {
  const sessions = state.sessions.filter((session) => session.date === date);
  const rest = state.restDays.find((day) => day.date === date);
  const checkin = state.checkins.find((item) => item.date === date);
  const visits = state.ptVisits.filter((visit) => visit.date === date);

  return (
    <section className="glass" style={{ padding: 18, marginTop: 16 }}>
      <h2 className="display" style={{ margin: 0, fontSize: "1.8rem" }}>
        {formatLongDate(date)}
      </h2>
      {future ? (
        <p className="lede">Future days cannot be logged.</p>
      ) : (
        <>
          <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
            {state.routines
              .filter((routine) => !routine.archived)
              .map((routine) => {
                const session = sessions.find((item) => item.routineId === routine.id);
                return (
                  <div
                    key={routine.id}
                    style={{
                      padding: 14,
                      borderRadius: 18,
                      border: "1px solid var(--line)",
                      background: "rgba(255,255,255,0.03)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <p style={{ margin: 0, fontWeight: 600 }}>{routine.name}</p>
                        <p className="lede" style={{ marginTop: 4 }}>
                          {session
                            ? session.completed
                              ? `Completed · ${safetyLabel(session.safety)}`
                              : "In progress"
                            : "Not logged"}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ width: "auto", minWidth: 84, padding: "0 16px" }}
                        onClick={() =>
                          session
                            ? onOpenSession(session)
                            : void onStart(routine.id, date)
                        }
                      >
                        {session ? "Open" : "Log"}
                      </button>
                    </div>
                    {session ? (
                      <button
                        type="button"
                        onClick={() => void onDeleteSession(session.id)}
                        style={{
                          marginTop: 10,
                          border: 0,
                          background: "transparent",
                          color: "var(--danger)",
                          padding: 0,
                          minHeight: 44,
                        }}
                      >
                        Delete session
                      </button>
                    ) : null}
                  </div>
                );
              })}
          </div>
          {checkin ? (
            <p className="lede tabular">
              Check-in · back {checkin.lowBack}/5 · neck {checkin.neckNerve}/5 · awareness{" "}
              {checkin.aptAwareness}/5
            </p>
          ) : null}
          {visits.map((visit) => (
            <p key={visit.id} className="lede">
              PT · {visit.provider}
              {visit.focus ? ` · ${visit.focus}` : ""}
            </p>
          ))}
          <div style={{ marginTop: 14 }}>
            {rest ? (
              <button type="button" className="btn-ghost" onClick={() => void onClearRest(date)}>
                Clear rest day
              </button>
            ) : (
              <button type="button" className="btn-ghost" onClick={() => void onRest(date)}>
                Mark rest day
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function dayMarks(state: AppState, date: string) {
  const apt = state.routines.find((routine) => routine.slug === "daily-apt");
  const scapula = state.routines.find((routine) => routine.slug === "scapula-neck");
  const strength = state.routines.find((routine) => routine.slug === "structural-strength");
  const goata = state.routines.find((routine) => routine.slug === "daily-goata");
  const airplane = state.routines.find((routine) => routine.slug === "apt-airplane");
  return {
    apt: state.sessions.some(
      (session) =>
        session.date === date && session.completed && session.routineId === apt?.id,
    ),
    scapula: state.sessions.some(
      (session) =>
        session.date === date &&
        session.completed &&
        session.routineId === scapula?.id,
    ),
    strength: state.sessions.some(
      (session) =>
        session.date === date &&
        session.completed &&
        session.routineId === strength?.id,
    ),
    goata: state.sessions.some(
      (session) =>
        session.date === date && session.completed && session.routineId === goata?.id,
    ),
    airplane: state.sessions.some(
      (session) =>
        session.date === date &&
        session.completed &&
        session.routineId === airplane?.id,
    ),
    pt: state.ptVisits.some((visit) => visit.date === date),
    rest: state.restDays.some((day) => day.date === date),
  };
}

function buildMonth(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const startPad = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: startPad }, () => null);
  for (let day = 1; day <= days; day += 1) {
    cells.push(
      `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    );
  }
  return cells;
}

function Dot({ color }: { color: string }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 6,
        height: 6,
        borderRadius: 99,
        background: color,
      }}
    />
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <Dot color={color} />
      {label}
    </span>
  );
}

function safetyLabel(safety: Session["safety"]) {
  if (safety === "mild_tightness") return "mild tightness";
  if (safety === "tingling_or_pop") return "tingling or pop";
  if (safety === "pain_free") return "pain-free";
  return "no safety check";
}

"use client";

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
    <div className="space-y-5">
      <header>
        <h1 className="display text-4xl">History</h1>
        <p className="mt-2 text-[var(--muted)]">
          Tap a day to review, edit, or log a session. Future dates stay closed.
        </p>
      </header>

      <section className="card p-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="touch rounded-2xl border border-[var(--line)] px-4"
            onClick={() => shift(-1)}
          >
            Prev
          </button>
          <h2 className="display text-2xl">{monthLabel(year, month)}</h2>
          <button
            type="button"
            className="touch rounded-2xl border border-[var(--line)] px-4"
            onClick={() => shift(1)}
          >
            Next
          </button>
        </div>
        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {cells.map((cell, index) => {
            if (!cell) return <span key={`empty-${index}`} />;
            const marks = dayMarks(state, cell);
            const disabled = cell > state.today;
            return (
              <button
                key={cell}
                type="button"
                disabled={disabled}
                onClick={() => onSelectDate(cell)}
                className={`min-h-14 rounded-2xl px-1 py-2 text-sm ${
                  selected === cell
                    ? "bg-[var(--sage)] text-white"
                    : disabled
                      ? "text-[var(--line)]"
                      : "bg-[var(--paper)]"
                }`}
              >
                <span className="block font-medium">{Number(cell.slice(8))}</span>
                <span className="mt-1 flex justify-center gap-0.5">
                  {marks.apt ? <Dot color={selected === cell ? "#fff" : "#2b6754"} /> : null}
                  {marks.scapula ? (
                    <Dot color={selected === cell ? "#f3e0d4" : "#b8613a"} />
                  ) : null}
                  {marks.rest ? <Dot color={selected === cell ? "#dceae3" : "#6d675c"} /> : null}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-[var(--muted)]">
          <Legend color="#2b6754" label="APT" />
          <Legend color="#b8613a" label="Scapula" />
          <Legend color="#6d675c" label="Rest" />
        </div>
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

  return (
    <section className="card p-5">
      <h2 className="display text-2xl">{formatLongDate(date)}</h2>
      {future ? (
        <p className="mt-3 text-sm text-[var(--muted)]">Future days cannot be logged.</p>
      ) : (
        <>
          <div className="mt-4 space-y-3">
            {state.routines
              .filter((routine) => !routine.archived)
              .map((routine) => {
                const session = sessions.find((item) => item.routineId === routine.id);
                return (
                  <div
                    key={routine.id}
                    className="rounded-2xl bg-[var(--paper)] px-4 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">{routine.name}</p>
                        <p className="text-sm text-[var(--muted)]">
                          {session
                            ? session.completed
                              ? `Completed · ${safetyLabel(session.safety)}`
                              : "In progress"
                            : "Not logged"}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="touch rounded-2xl bg-[var(--sage)] px-3 text-sm text-white"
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
                        className="mt-2 text-sm text-[var(--danger)]"
                        onClick={() => void onDeleteSession(session.id)}
                      >
                        Delete session
                      </button>
                    ) : null}
                  </div>
                );
              })}
          </div>
          {checkin ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Check-in · back {checkin.lowBack}/5 · neck {checkin.neckNerve}/5 · awareness{" "}
              {checkin.aptAwareness}/5
            </p>
          ) : null}
          <div className="mt-4 flex gap-2">
            {rest ? (
              <button
                type="button"
                className="touch flex-1 rounded-2xl border border-[var(--line)]"
                onClick={() => void onClearRest(date)}
              >
                Clear rest day
              </button>
            ) : (
              <button
                type="button"
                className="touch flex-1 rounded-2xl border border-[var(--line)]"
                onClick={() => void onRest(date)}
              >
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
      className="inline-block h-1.5 w-1.5 rounded-full"
      style={{ background: color }}
    />
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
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

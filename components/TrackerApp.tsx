"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchState, postState } from "@/lib/client";
import type { AppState, Session } from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { ProgressView } from "./ProgressView";
import { SettingsView } from "./SettingsView";
import { TodayView } from "./TodayView";
import { WorkoutRunner } from "./WorkoutRunner";

type Tab = "today" | "history" | "progress" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "history", label: "History" },
  { id: "progress", label: "Progress" },
  { id: "settings", label: "Settings" },
];

export function TrackerApp() {
  const [tab, setTab] = useState<Tab>("today");
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [historyDate, setHistoryDate] = useState<string | null>(null);

  useEffect(() => {
    fetchState()
      .then(setState)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load the log");
      });
  }, []);

  const activeSession = useMemo(
    () => state?.sessions.find((session) => session.id === activeSessionId) ?? null,
    [state, activeSessionId],
  );

  async function run(path: string, body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const next = await postState(path, body);
      setState(next);
      return next;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(message);
      throw err;
    } finally {
      setBusy(false);
    }
  }

  async function openSession(routineId: string, date: string) {
    const next = await run("/api/sessions", { action: "start", routineId, date });
    const session = next.sessions.find(
      (item) => item.routineId === routineId && item.date === date,
    );
    if (session) setActiveSessionId(session.id);
  }

  if (!state) {
    return (
      <div className="app-shell items-center justify-center px-6">
        <p className="display text-3xl">Stability Log</p>
        <p className="mt-3 text-[var(--muted)]">
          {error ?? "Loading your training log…"}
        </p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <main className="app-main" aria-hidden={activeSession ? true : undefined}>
        {state.viewer.simulated ? (
          <p className="mb-4 rounded-2xl bg-[var(--sage-soft)] px-4 py-3 text-sm text-[var(--sage-2)]">
            Local preview is using a simulated viewer. Published sign-in will attach this
            log to your account.
          </p>
        ) : null}
        {error ? (
          <p className="mb-4 rounded-2xl bg-[var(--clay-soft)] px-4 py-3 text-sm text-[var(--clay)]">
            {error}
          </p>
        ) : null}

        {tab === "today" ? (
          <TodayView
            state={state}
            busy={busy}
            onStart={openSession}
            onCheckin={(payload) => run("/api/checkins", payload)}
            onRest={() =>
              run("/api/rest-days", { date: state.today, notes: "Rest day" })
            }
          />
        ) : null}
        {tab === "history" ? (
          <CalendarView
            state={state}
            selectedDate={historyDate}
            onSelectDate={setHistoryDate}
            onStart={openSession}
            onRest={(date) => run("/api/rest-days", { date, notes: "Rest day" })}
            onClearRest={(date) =>
              run("/api/rest-days", { action: "delete", date })
            }
            onOpenSession={(session: Session) => setActiveSessionId(session.id)}
            onDeleteSession={(sessionId) =>
              run("/api/sessions", { action: "delete", sessionId })
            }
          />
        ) : null}
        {tab === "progress" ? <ProgressView state={state} /> : null}
        {tab === "settings" ? (
          <SettingsView
            state={state}
            busy={busy}
            onSave={(body) => run("/api/settings", body)}
            onImported={setState}
          />
        ) : null}
      </main>

      <nav className="tabbar" aria-label="Primary" hidden={Boolean(activeSession)}>
        <div className="tabbar-inner">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`touch rounded-2xl text-sm font-medium ${
                tab === item.id
                  ? "bg-[var(--sage)] text-white"
                  : "bg-transparent text-[var(--muted)]"
              }`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </nav>

      {activeSession ? (
        <WorkoutRunner
          key={activeSession.id}
          state={state}
          session={activeSession}
          busy={busy}
          onClose={() => setActiveSessionId(null)}
          onSave={(payload) => run("/api/sessions", { action: "save", ...payload })}
          onComplete={async (payload) => {
            await run("/api/sessions", { action: "complete", ...payload });
            setActiveSessionId(null);
          }}
        />
      ) : null}
    </div>
  );
}

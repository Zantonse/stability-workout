"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchState, postState } from "@/lib/client";
import type { AppState, Session } from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { ProgressView } from "./ProgressView";
import { PtLogView } from "./PtLogView";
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

function TabIcon({ id }: { id: Tab }) {
  if (id === "today") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />
      </svg>
    );
  }
  if (id === "history") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M8 3.5v3M16 3.5v3M4 10h16" />
      </svg>
    );
  }
  if (id === "progress") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19V11M12 19V6M19 19v-5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3V20.5M4.8 7.2l1.9 1.1M17.3 15.7l1.9 1.1M4.8 16.8l1.9-1.1M17.3 8.3l1.9-1.1" />
    </svg>
  );
}

export function TrackerApp() {
  const [tab, setTab] = useState<Tab>("today");
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [historyDate, setHistoryDate] = useState<string | null>(null);
  const [ptOpen, setPtOpen] = useState(false);

  useEffect(() => {
    fetchState()
      .then(setState)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load the log");
      });
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [tab, activeSessionId, ptOpen]);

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
        <p className="display" style={{ fontSize: "2.4rem" }}>
          Stability Log
        </p>
        <p className="lede">{error ?? "Loading your training log…"}</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <main className="app-main" aria-hidden={activeSession ? true : undefined}>
        {state.viewer.simulated ? (
          <p className="banner">
            Local preview is using a simulated viewer. Published sign-in will attach this
            log to your account.
          </p>
        ) : null}
        {error ? <p className="banner banner-error">{error}</p> : null}

        {ptOpen ? (
          <PtLogView
            state={state}
            busy={busy}
            onBack={() => setPtOpen(false)}
            onSave={(body) => run("/api/pt", body)}
          />
        ) : null}
        {!ptOpen && tab === "today" ? (
          <TodayView
            state={state}
            busy={busy}
            onStart={openSession}
            onCheckin={(payload) => run("/api/checkins", payload)}
            onRest={() =>
              run("/api/rest-days", { date: state.today, notes: "Rest day" })
            }
            onOpenPt={() => setPtOpen(true)}
            onCheckHomework={(homeworkId, completed) =>
              run("/api/pt", {
                action: "check-homework",
                id: homeworkId,
                date: state.today,
                completed,
              })
            }
          />
        ) : null}
        {!ptOpen && tab === "history" ? (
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
            onOpenPt={() => setPtOpen(true)}
          />
        ) : null}
        {!ptOpen && tab === "progress" ? <ProgressView state={state} /> : null}
        {!ptOpen && tab === "settings" ? (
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
              className="tab"
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => {
                setPtOpen(false);
                setTab(item.id);
              }}
            >
              <TabIcon id={item.id} />
              <span>{item.label}</span>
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
          onSwitch={openSession}
        />
      ) : null}
    </div>
  );
}

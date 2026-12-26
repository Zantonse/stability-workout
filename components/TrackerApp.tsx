"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchState, flushQueue, postState } from "@/lib/client";
import type { AppState, Session } from "@/lib/types";
import { CalendarView } from "./CalendarView";
import { CoachView } from "./CoachView";
import { ProgressView } from "./ProgressView";
import { PtLogView } from "./PtLogView";
import { SettingsView } from "./SettingsView";
import { TodayView } from "./TodayView";
import { WorkoutRunner } from "./WorkoutRunner";

type Tab = "today" | "coach" | "history" | "progress" | "settings";

const TABS: { id: Tab; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "coach", label: "Coach" },
  { id: "history", label: "History" },
  { id: "progress", label: "Progress" },
  { id: "settings", label: "Settings" },
];

function TabIcon({ id }: { id: Tab }) {
  if (id === "today") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4.5 11.2 12 4.8l7.5 6.4" />
        <path d="M7 10.8V19h10v-8.2" />
      </svg>
    );
  }
  if (id === "coach") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 6.5h14v9.2H9.2L5 19.2V6.5z" />
        <path d="M8.2 10h7.6M8.2 13h5.2" />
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
      <circle cx="12" cy="12" r="3.1" />
      <path d="M10.2 3.8h3.6l.5 2.1 1.8.8 1.9-1.1 2.5 2.5-1.1 1.9.8 1.8 2.1.5v3.6l-2.1.5-.8 1.8 1.1 1.9-2.5 2.5-1.9-1.1-1.8.8-.5 2.1h-3.6l-.5-2.1-1.8-.8-1.9 1.1-2.5-2.5 1.1-1.9-.8-1.8-2.1-.5v-3.6l2.1-.5.8-1.8-1.1-1.9 2.5-2.5 1.9 1.1 1.8-.8z" />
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
  const [briefFocus, setBriefFocus] = useState(false);
  const [milestoneFocus, setMilestoneFocus] = useState(false);

  useEffect(() => {
    fetchState()
      .then(setState)
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Could not load the log");
      });
    const onOnline = () => {
      void flushQueue()
        .then(() => fetchState())
        .then(setState)
        .catch(() => undefined);
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  useEffect(() => {
    if (tab === "progress" && milestoneFocus) {
      document.getElementById("milestones")?.scrollIntoView({ block: "start" });
      return;
    }
    if (tab === "coach" && briefFocus) {
      document.getElementById("appointment-brief")?.scrollIntoView({ block: "start" });
      return;
    }
    window.scrollTo({ top: 0, left: 0 });
  }, [tab, activeSessionId, ptOpen, briefFocus, milestoneFocus]);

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
            onOpenBrief={() => {
              setPtOpen(false);
              setBriefFocus(true);
              setTab("coach");
            }}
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
            onOpenMilestones={() => {
              setMilestoneFocus(true);
              setTab("progress");
            }}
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
        {!ptOpen && tab === "coach" ? <CoachView state={state} focusBrief={briefFocus} /> : null}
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
        {!ptOpen && tab === "progress" ? (
          <ProgressView
            state={state}
            busy={busy}
            onSaveMilestone={(body) => run("/api/milestones", body)}
          />
        ) : null}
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
                setBriefFocus(false);
                setMilestoneFocus(false);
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
          }}
          onSwitch={openSession}
        />
      ) : null}
    </div>
  );
}

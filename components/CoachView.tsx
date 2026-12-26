"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { answerCoach, buildAppointmentBrief, type CoachAnswer } from "@/lib/coach";
import type { AppState } from "@/lib/types";

const PROMPTS = [
  "What should I do today?",
  "Right hip feels tight after tennis—what should I swap?",
  "Neck/shoulder felt tingly—how do I dial back?",
  "Am I ready for more Phase 2?",
  "Summarize my last 30 days",
];

type Props = {
  state: AppState;
  focusBrief?: boolean;
};

export function CoachView({ state, focusBrief = false }: Props) {
  const [question, setQuestion] = useState(PROMPTS[0]);
  const [answer, setAnswer] = useState<CoachAnswer>(() => answerCoach(state, PROMPTS[0]));
  const [enhanced, setEnhanced] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const brief = useMemo(() => buildAppointmentBrief(state), [state]);
  const answerRef = useRef<HTMLElement | null>(null);

  function ask(nextQuestion: string) {
    const trimmed = nextQuestion.trim() || PROMPTS[0];
    setQuestion(trimmed);
    setEnhanced(null);
    setAnswer(answerCoach(state, trimmed));
    window.requestAnimationFrame(() => {
      answerRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    void fetch("/api/coach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question: trimmed, today: state.today }),
    })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { answer?: CoachAnswer; enhanced?: string | null };
        if (data.answer) setAnswer(data.answer);
        if (data.enhanced) setEnhanced(data.enhanced);
      })
      .catch(() => undefined);
  }

  return (
    <div className="coach-screen">
      <section className="page-hero no-print">
        <Image src="/images/scapula-wall.jpg" alt="" fill sizes="(max-width: 760px) 100vw, 760px" />
        <div className="scrim" />
        <div className="hero-copy">
          <p className="kicker">From your log</p>
          <h1 className="display">Coach</h1>
        </div>
      </section>
      <p className="lede no-print" style={{ marginBottom: 16 }}>
        Answers use your saved sessions, symptom flags, homework, and milestones. No account key is required.
      </p>

      <section className="glass coach-card no-print">
        <div className="coach-prompts">
          {PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="coach-prompt"
              aria-pressed={question === prompt}
              onClick={() => ask(prompt)}
            >
              {prompt}
            </button>
          ))}
        </div>
        <form
          className="coach-ask"
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
        >
          <label>
            Ask about today, a tight joint, or the last month
            <input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              className="field"
              maxLength={400}
            />
          </label>
          <button type="submit" className="btn-primary">
            Ask coach
          </button>
        </form>
        <article className="coach-answer" ref={answerRef}>
          <p className="kicker">{answer.title}</p>
          <p className="coach-summary">{answer.summary}</p>
          <ul>
            {answer.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {enhanced ? <p className="lede">{enhanced}</p> : null}
          <p className="coach-safety">{answer.safety}</p>
        </article>
      </section>

      <section
        className={`glass brief-sheet${focusBrief ? " is-focus" : ""}`}
        id="appointment-brief"
      >
        <p className="kicker">Clinic</p>
        <h2 className="display" style={{ margin: "6px 0 0", fontSize: "1.8rem" }}>
          Appointment brief
        </h2>
        <p className="lede no-print">
          One page for your PT: 30-day adherence, active drills, symptom flags, milestones, and homework.
        </p>
        <pre className="brief-text">{brief}</pre>
        <div className="brief-actions no-print">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              void navigator.clipboard.writeText(brief).then(() => setCopied(true));
            }}
          >
            {copied ? "Copied" : "Copy summary"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              document.body.classList.add("printing-brief");
              window.print();
              window.setTimeout(() => document.body.classList.remove("printing-brief"), 300);
            }}
          >
            Print / Save PDF
          </button>
        </div>
      </section>
    </div>
  );
}

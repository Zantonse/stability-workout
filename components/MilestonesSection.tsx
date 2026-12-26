"use client";

import { useMemo, useState } from "react";
import { formatShortDate } from "@/lib/dates";
import { compressPosturePhoto } from "@/lib/photo";
import { formatDelta, latestMilestone, milestoneDeltas } from "@/lib/stats";
import type { AppState, Milestone } from "@/lib/types";

type Props = {
  state: AppState;
  busy: boolean;
  onSave: (body: Record<string, unknown>) => Promise<unknown>;
};

const PRESETS = [10, 20, 30, 45];

export function MilestonesSection({ state, busy, onSave }: Props) {
  const milestones = useMemo(() => state.milestones ?? [], [state.milestones]);
  const latest = latestMilestone(milestones);
  const editing = milestones.find((item) => item.date === state.today) ?? null;
  const [date, setDate] = useState(editing?.date ?? state.today);
  const [balanceLeft, setBalanceLeft] = useState(editing?.balanceLeft ?? 20);
  const [balanceRight, setBalanceRight] = useState(editing?.balanceRight ?? 20);
  const [pelvicControl, setPelvicControl] = useState(editing?.pelvicControl ?? 3);
  const [note, setNote] = useState(editing?.note ?? "");
  const [photoJpeg, setPhotoJpeg] = useState<string | null>(editing?.photoJpeg ?? null);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const deltas = milestoneDeltas(milestones);
  const photos = useMemo(
    () =>
      [...milestones]
        .filter((item) => item.photoJpeg)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [milestones],
  );
  const before = photos[0];
  const latestPhoto = photos[photos.length - 1];

  function loadMilestone(item: Milestone) {
    setDate(item.date);
    setBalanceLeft(item.balanceLeft);
    setBalanceRight(item.balanceRight);
    setPelvicControl(item.pelvicControl);
    setNote(item.note);
    setPhotoJpeg(item.photoJpeg);
    setPhotoDirty(false);
    setMessage(null);
  }

  return (
    <section className="glass milestone-card" id="milestones">
      <p className="kicker">Monthly check-in</p>
      <h2 className="display" style={{ margin: "6px 0 0", fontSize: "1.8rem" }}>
        Milestones
      </h2>
      <p className="lede">
        Log single-leg balance, rib-down pelvic control, and an optional private side-profile photo.
      </p>

      {deltas ? (
        <p className="milestone-delta tabular">
          Since {formatShortDate(deltas.from)} · balance L {formatDelta(deltas.balanceLeft, "s")} · R{" "}
          {formatDelta(deltas.balanceRight, "s")} · control {formatDelta(deltas.pelvicControl, "")}
        </p>
      ) : latest ? (
        <p className="lede">
          Latest · L {latest.balanceLeft}s · R {latest.balanceRight}s · control {latest.pelvicControl}/5
        </p>
      ) : (
        <p className="lede">No milestone logged yet. The first check-in starts the trend.</p>
      )}

      <label className="milestone-label">
        Date
        <input
          type="date"
          max={state.today}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="field"
        />
      </label>

      <BalanceStepper label="Left balance" value={balanceLeft} onChange={setBalanceLeft} />
      <BalanceStepper label="Right balance" value={balanceRight} onChange={setBalanceRight} />

      <div className="milestone-scale" role="group" aria-label="Pelvic control">
        <span>Rib-down wall reach / pelvic control</span>
        <div className="milestone-scale-row">
          {[1, 2, 3, 4, 5].map((score) => (
            <button
              key={score}
              type="button"
              className="milestone-score"
              aria-pressed={pelvicControl === score}
              onClick={() => setPelvicControl(score)}
            >
              {score}
            </button>
          ))}
        </div>
        <p className="lede">1 is hard to stay stacked. 5 is calm and easy to hold.</p>
      </div>

      <label className="milestone-label">
        Short note
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="field"
          maxLength={400}
          placeholder="What felt steady, or what to mention to PT"
        />
      </label>

      <div className="milestone-photo">
        <label className="btn-ghost milestone-photo-pick">
          {photoJpeg ? "Replace side-profile photo" : "Add private side-profile photo"}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              void compressPosturePhoto(file)
                .then((next) => {
                  setPhotoJpeg(next);
                  setPhotoDirty(true);
                  setMessage(null);
                })
                .catch((err: unknown) =>
                  setMessage(err instanceof Error ? err.message : "Could not read that photo"),
                );
            }}
          />
        </label>
        {photoJpeg ? (
          <div className="milestone-photo-preview">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoJpeg} alt="Side-profile posture preview" />
            <button
              type="button"
              className="btn-ghost"
              disabled={busy}
              onClick={() => {
                setPhotoJpeg(null);
                setPhotoDirty(true);
              }}
            >
              Remove photo
            </button>
          </div>
        ) : (
          <p className="lede">Photos stay in this private log. They are resized on this device before saving.</p>
        )}
      </div>

      <button
        type="button"
        className="btn-primary"
        disabled={busy}
        style={{ marginTop: 14 }}
        onClick={() => {
          const current = milestones.find((item) => item.date === date);
          const body: Record<string, unknown> = {
            action: "save",
            id: current?.id,
            date,
            balanceLeft,
            balanceRight,
            pelvicControl,
            note,
          };
          if (photoDirty) body.photoJpeg = photoJpeg;
          void onSave(body)
            .then(() => {
              setPhotoDirty(false);
              setMessage("Milestone saved");
            })
            .catch((err: unknown) =>
              setMessage(err instanceof Error ? err.message : "Could not save milestone"),
            );
        }}
      >
        Save milestone
      </button>
      {message ? <p className="lede" style={{ color: "var(--cyan)" }}>{message}</p> : null}

      {before?.photoJpeg && latestPhoto?.photoJpeg && before.id !== latestPhoto.id ? (
        <div className="milestone-compare">
          <h3>Before vs latest</h3>
          <div className="milestone-compare-grid">
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={before.photoJpeg} alt={`Side profile on ${before.date}`} />
              <figcaption>Before · {formatShortDate(before.date)}</figcaption>
            </figure>
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={latestPhoto.photoJpeg} alt={`Side profile on ${latestPhoto.date}`} />
              <figcaption>Latest · {formatShortDate(latestPhoto.date)}</figcaption>
            </figure>
          </div>
        </div>
      ) : null}

      <div className="milestone-history">
        {milestones.length === 0 ? (
          <p className="lede">Saved check-ins will show here.</p>
        ) : (
          milestones.map((item) => (
            <article key={item.id} className="milestone-row">
              <button type="button" className="milestone-row-main" onClick={() => loadMilestone(item)}>
                <strong>{formatShortDate(item.date)}</strong>
                <span>
                  L {item.balanceLeft}s · R {item.balanceRight}s · {item.pelvicControl}/5
                </span>
                {item.note ? <span className="lede">{item.note}</span> : null}
              </button>
              <div className="milestone-row-actions">
                {item.photoJpeg ? (
                  <button
                    type="button"
                    className="note-toggle"
                    disabled={busy}
                    onClick={() =>
                      void onSave({ action: "delete-photo", id: item.id }).then(() => {
                        if (date === item.date) {
                          setPhotoJpeg(null);
                          setPhotoDirty(false);
                        }
                      })
                    }
                  >
                    Delete photo
                  </button>
                ) : null}
                <button
                  type="button"
                  className="note-toggle"
                  disabled={busy}
                  onClick={() => void onSave({ action: "delete", id: item.id })}
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function BalanceStepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="balance-stepper">
      <span>{label}</span>
      <div className="balance-stepper-controls">
        <button
          type="button"
          className="btn-ghost"
          aria-label={`Decrease ${label}`}
          onClick={() => onChange(Math.max(0, value - 1))}
        >
          −
        </button>
        <strong className="tabular">{value}s</strong>
        <button
          type="button"
          className="btn-ghost"
          aria-label={`Increase ${label}`}
          onClick={() => onChange(Math.min(180, value + 1))}
        >
          +
        </button>
      </div>
      <div className="balance-presets">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className="balance-preset"
            aria-pressed={value === preset}
            onClick={() => onChange(preset)}
          >
            {preset}s
          </button>
        ))}
      </div>
    </div>
  );
}

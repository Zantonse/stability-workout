import { isDateString } from "./dates";
import type { Cadence, ExerciseUnit, SafetyStatus } from "./types";

export function asString(value: unknown, max = 2000): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export function asInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function asBool(value: unknown): boolean {
  return value === true;
}

export function asDate(value: unknown): string | null {
  return typeof value === "string" && isDateString(value) ? value : null;
}

export function asSafety(value: unknown): SafetyStatus | null {
  if (value === "pain_free" || value === "mild_tightness" || value === "tingling_or_pop") {
    return value;
  }
  return null;
}

export function asCadence(value: unknown): Cadence {
  return value === "weekly" ? "weekly" : "daily";
}

export function asUnit(value: unknown): ExerciseUnit {
  if (value === "breaths" || value === "hold" || value === "habit") return value;
  return "reps";
}

export function asScore(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) return null;
  return n;
}

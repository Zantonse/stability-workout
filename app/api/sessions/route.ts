import { requireOwner } from "@/lib/auth";
import { clampToday, isAllowedLogDate } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import {
  completeSession,
  deleteSession,
  loadState,
  saveSession,
  startSession,
} from "@/lib/store";
import { asBool, asDate, asInt, asLoadValue, asSafety, asString } from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const action = asString(body.action, 40);

    if (action === "start") {
      const routineId = asString(body.routineId, 80);
      const date = asDate(body.date);
      if (!routineId || !date || !isAllowedLogDate(date, today)) {
        return error("Choose a valid routine and a date that is not in the future");
      }
      await startSession(owner.ownerKey, routineId, date);
    } else if (action === "save") {
      const sessionId = asString(body.sessionId, 80);
      if (!sessionId) return error("Missing session");
      const items = Array.isArray(body.items) ? body.items : [];
      if (items.length > 200) return error("Too many sets");
      const exerciseNotesRaw =
        body.exerciseNotes && typeof body.exerciseNotes === "object"
          ? (body.exerciseNotes as Record<string, unknown>)
          : {};
      const exerciseNotes: Record<string, string> = {};
      for (const [key, value] of Object.entries(exerciseNotesRaw).slice(0, 40)) {
        exerciseNotes[key.slice(0, 80)] = asString(value, 1000);
      }
      await saveSession(owner.ownerKey, {
        sessionId,
        notes: asString(body.notes, 2000),
        items: items.map((item) => {
          const row = item as Record<string, unknown>;
          return {
            id: asString(row.id, 80),
            actualReps:
              row.actualReps == null ? null : asInt(row.actualReps, 0, 200, 0),
            holdSeconds: asInt(row.holdSeconds, 0, 120, 0),
            completed: asBool(row.completed),
            targetReps: asInt(row.targetReps, 0, 200, 0),
            loadValue: asLoadValue(row.loadValue),
            loadUnit:
              row.loadUnit === "kg" || row.loadUnit === "lb" ? row.loadUnit : "",
          };
        }),
        exerciseNotes,
      });
    } else if (action === "complete") {
      const sessionId = asString(body.sessionId, 80);
      const safety = asSafety(body.safety);
      if (!sessionId || !safety) return error("Finish with a safety check");
      await completeSession(
        owner.ownerKey,
        sessionId,
        safety,
        asString(body.notes, 2000),
      );
    } else if (action === "delete") {
      const sessionId = asString(body.sessionId, 80);
      if (!sessionId) return error("Missing session");
      await deleteSession(owner.ownerKey, sessionId);
    } else {
      return error("Unknown session action");
    }

    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save session";
    const status = message.includes("not found") ? 404 : 400;
    return error(message, status);
  }
}

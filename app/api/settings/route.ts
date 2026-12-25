import { requireOwner } from "@/lib/auth";
import { clampToday, isDateString } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import {
  archiveExercise,
  loadState,
  saveExercise,
  saveRoutine,
  updateSettings,
} from "@/lib/store";
import {
  asBool,
  asCadence,
  asInt,
  asLoadUnit,
  asLoadValue,
  asString,
  asUnit,
} from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const action = asString(body.action, 40);

    if (action === "profile") {
      const restSeconds = asInt(body.restSeconds, 15, 180, 45);
      const blockStart =
        typeof body.blockStart === "string" && isDateString(body.blockStart)
          ? body.blockStart
          : undefined;
      await updateSettings(owner.ownerKey, {
        restSeconds,
        blockStart,
        displayName: asString(body.displayName, 80) || undefined,
      });
    } else if (action === "routine") {
      const name = asString(body.name, 80);
      if (!name) return error("Routine name is required");
      await saveRoutine(owner.ownerKey, {
        id: asString(body.id, 80) || undefined,
        name,
        description: asString(body.description, 400),
        cadence: asCadence(body.cadence),
        weeklyTarget: asInt(body.weeklyTarget, 1, 7, 3),
        durationMin: asInt(body.durationMin, 1, 90, 10),
      });
    } else if (action === "exercise") {
      const name = asString(body.name, 80);
      const routineId = asString(body.routineId, 80);
      if (!name || !routineId) return error("Exercise name and routine are required");
      await saveExercise(owner.ownerKey, {
        id: asString(body.id, 80) || undefined,
        routineId,
        name,
        cue: asString(body.cue, 800),
        sets: asInt(body.sets, 1, 8, 2),
        reps: asInt(body.reps, 1, 50, 8),
        holdSeconds: asInt(body.holdSeconds, 0, 60, 0),
        unit: asUnit(body.unit),
        perSide: asBool(body.perSide),
        tracksLoad: asBool(body.tracksLoad),
        loadValue: asLoadValue(body.loadValue),
        loadUnit: asLoadUnit(body.loadUnit),
        repMax:
          body.repMax == null || body.repMax === ""
            ? null
            : asInt(body.repMax, 1, 50, 8),
      });
    } else if (action === "archive-exercise") {
      const id = asString(body.id, 80);
      if (!id) return error("Missing exercise");
      await archiveExercise(owner.ownerKey, id);
    } else {
      return error("Unknown settings action");
    }

    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save settings";
    return error(message, message.includes("not found") ? 404 : 400);
  }
}

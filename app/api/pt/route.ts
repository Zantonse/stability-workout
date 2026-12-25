import { requireOwner } from "@/lib/auth";
import { clampToday, isAllowedLogDate, isDateString } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import {
  archivePtHomework,
  deletePtVisit,
  loadState,
  savePtHomework,
  savePtVisit,
  setPtHomeworkCheck,
} from "@/lib/store";
import {
  asBool,
  asDate,
  asInt,
  asOptionalDate,
  asString,
} from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const action = asString(body.action, 40);

    if (action === "visit") {
      const date = asDate(body.date);
      const provider = asString(body.provider, 80);
      if (!date || !isAllowedLogDate(date, today)) {
        return error("Choose a visit date that is not in the future");
      }
      if (!provider) return error("Provider or clinic name is required");
      const nextVisitDate = asOptionalDate(body.nextVisitDate);
      if (body.nextVisitDate && !nextVisitDate) {
        return error("Next visit date is invalid");
      }
      if (nextVisitDate && !isDateString(nextVisitDate)) {
        return error("Next visit date is invalid");
      }
      await savePtVisit(owner.ownerKey, {
        id: asString(body.id, 80) || undefined,
        date,
        provider,
        focus: asString(body.focus, 160),
        notes: asString(body.notes, 2000),
        nextVisitDate,
      });
    } else if (action === "delete-visit") {
      const id = asString(body.id, 80);
      if (!id) return error("Missing visit");
      await deletePtVisit(owner.ownerKey, id);
    } else if (action === "homework") {
      const name = asString(body.name, 80);
      if (!name) return error("Homework name is required");
      await savePtHomework(owner.ownerKey, {
        id: asString(body.id, 80) || undefined,
        name,
        sets: asInt(body.sets, 1, 8, 2),
        reps: asInt(body.reps, 1, 50, 8),
        holdSeconds: asInt(body.holdSeconds, 0, 60, 0),
        cue: asString(body.cue, 800),
      });
    } else if (action === "archive-homework") {
      const id = asString(body.id, 80);
      if (!id) return error("Missing homework");
      await archivePtHomework(owner.ownerKey, id);
    } else if (action === "check-homework") {
      const id = asString(body.id, 80);
      const date = asDate(body.date) ?? today;
      if (!id || !isAllowedLogDate(date, today)) {
        return error("Choose a homework drill and a date that is not in the future");
      }
      await setPtHomeworkCheck(owner.ownerKey, id, date, asBool(body.completed));
    } else {
      return error("Unknown PT action");
    }

    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save PT log";
    return error(message, message.includes("not found") ? 404 : 400);
  }
}

import { requireOwner } from "@/lib/auth";
import { clampToday, isAllowedLogDate } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import { loadState, upsertCheckin } from "@/lib/store";
import { asDate, asScore, asString } from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const date = asDate(body.date) ?? today;
    const lowBack = asScore(body.lowBack);
    const neckNerve = asScore(body.neckNerve);
    const aptAwareness = asScore(body.aptAwareness);
    if (!isAllowedLogDate(date, today) || !lowBack || !neckNerve || !aptAwareness) {
      return error("Use a 1–5 score for each check-in item");
    }
    await upsertCheckin(owner.ownerKey, {
      date,
      lowBack,
      neckNerve,
      aptAwareness,
      notes: asString(body.notes, 1000),
    });
    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    console.error("checkin_failed", err instanceof Error ? err.message : "unknown");
    return error("Could not save check-in", 500);
  }
}

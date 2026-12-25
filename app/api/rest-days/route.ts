import { requireOwner } from "@/lib/auth";
import { clampToday, isAllowedLogDate } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import { deleteRestDay, loadState, upsertRestDay } from "@/lib/store";
import { asDate, asString } from "@/lib/validate";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    const date = asDate(body.date);
    if (!date || !isAllowedLogDate(date, today)) {
      return error("Rest days can only be logged for today or earlier");
    }
    if (body.action === "delete") {
      await deleteRestDay(owner.ownerKey, date);
    } else {
      await upsertRestDay(owner.ownerKey, date, asString(body.notes, 500));
    }
    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    console.error("rest_day_failed", err instanceof Error ? err.message : "unknown");
    return error("Could not update rest day", 500);
  }
}

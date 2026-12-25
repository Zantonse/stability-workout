import { requireOwner } from "@/lib/auth";
import { clampToday } from "@/lib/dates";
import { error, json, readJson } from "@/lib/http";
import { importBackup, loadState } from "@/lib/store";

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const body = (await readJson(request, 1_500_000)) as Record<string, unknown>;
    const today = clampToday(typeof body.today === "string" ? body.today : null);
    await importBackup(owner.ownerKey, body.backup ?? body);
    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not import backup";
    return error(message, 400);
  }
}

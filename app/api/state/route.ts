import { requireOwner } from "@/lib/auth";
import { clampToday } from "@/lib/dates";
import { error, json } from "@/lib/http";
import { loadState } from "@/lib/store";

export async function GET(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  try {
    const url = new URL(request.url);
    const today = clampToday(url.searchParams.get("today"));
    const state = await loadState(owner.ownerKey, today, {
      name: owner.identity.name,
      simulated: owner.identity.simulated,
    });
    return json(state);
  } catch (err) {
    console.error("state_failed", err instanceof Error ? err.message : "unknown");
    return error("Could not load your training log", 500);
  }
}

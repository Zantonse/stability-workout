import { localToday } from "./dates";
import type { AppState } from "./types";

async function parseState(response: Response): Promise<AppState> {
  const data = (await response.json()) as AppState & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

export async function fetchState(): Promise<AppState> {
  const today = localToday();
  const response = await fetch(`/api/state?today=${today}`, { cache: "no-store" });
  return parseState(response);
}

export async function postState(path: string, body: Record<string, unknown>) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, today: localToday() }),
  });
  return parseState(response);
}

export async function downloadBackup() {
  const today = localToday();
  const response = await fetch(`/api/export?today=${today}`, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not export backup");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `stability-log-${today}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

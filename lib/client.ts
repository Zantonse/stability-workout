import { localToday } from "./dates";
import {
  applyLocalMutation,
  cacheState,
  enqueueMutation,
  isNetworkFailure,
  readCachedState,
  readQueue,
  remapQueuedBody,
  writeQueue,
} from "./offline";
import type { AppState } from "./types";

function normalizeState(state: AppState): AppState {
  return {
    ...state,
    milestones: Array.isArray(state.milestones) ? state.milestones : [],
  };
}

async function parseState(response: Response): Promise<AppState> {
  const data = (await response.json()) as AppState & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return normalizeState(data);
}

export async function fetchState(): Promise<AppState> {
  const today = localToday();
  try {
    const flushed = await flushQueue();
    if (!flushed) {
      const cached = readCachedState();
      if (cached) return normalizeState(cached);
    }
    const response = await fetch(`/api/state?today=${today}`, { cache: "no-store" });
    if (response.status === 401 || response.status === 403) {
      throw new Error("Sign in to open this log");
    }
    const state = await parseState(response);
    cacheState(state);
    return state;
  } catch (error) {
    const cached = readCachedState();
    if (cached && isNetworkFailure(error)) return normalizeState(cached);
    throw error;
  }
}

export async function postState(path: string, body: Record<string, unknown>) {
  const payload = { ...body, today: localToday() };
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error("Sign in to save this log");
    }
    const state = await parseState(response);
    cacheState(state);
    return state;
  } catch (error) {
    if (!isNetworkFailure(error)) throw error;
    const cached = readCachedState();
    if (!cached) throw error;
    enqueueMutation({ path, body: payload });
    const next = applyLocalMutation(normalizeState(cached), path, payload);
    cacheState(next);
    return next;
  }
}

export async function flushQueue() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return readQueue().length === 0;
  const queue = readQueue();
  if (queue.length === 0) return true;
  const localSnapshot = readCachedState();
  let serverState = localSnapshot;
  const remaining: typeof queue = [];
  for (const [index, entry] of queue.entries()) {
    try {
      const body =
        localSnapshot && serverState
          ? remapQueuedBody(entry.body, localSnapshot, serverState)
          : entry.body;
      const response = await fetch(entry.path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      if (response.status === 401 || response.status === 403) {
        remaining.push(...queue.slice(index));
        break;
      }
      serverState = await parseState(response);
    } catch {
      remaining.push(...queue.slice(index));
      break;
    }
  }
  writeQueue(remaining);
  if (remaining.length === 0 && serverState) cacheState(serverState);
  return remaining.length === 0;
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

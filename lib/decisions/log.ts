// Decision log kept in the browser (docs/ARCHITECTURE.md "Storage"). Storage can be blocked or full, so every access is guarded.
export interface DecisionInput {
  kind: "experiment" | "budget";
  verdict: "approved" | "rejected";
  reason: string;
  month: string; // data month the decision was based on
  campaign_id: string | null; // null = whole account
  title: string;
  detail: string[]; // what was decided on, as shown at the time
}
export interface Decision extends DecisionInput { id: string; created_at: string }
export interface Store { getItem(key: string): string | null; setItem(key: string, value: string): void }

const KEY = "cic.decisions.v1";

// null when there is no reason: a decision without one cannot be recorded.
export function newDecision(input: DecisionInput, now = new Date()): Decision | null {
  const reason = input.reason.trim();
  if (reason === "") return null;
  return { ...input, reason, id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`, created_at: now.toISOString() };
}

function isDecision(v: unknown): v is Decision {
  if (typeof v !== "object" || v === null) return false;
  const d = v as Record<string, unknown>;
  return ["id", "created_at", "reason", "month", "title"].every((k) => typeof d[k] === "string")
    && (d.kind === "experiment" || d.kind === "budget")
    && (d.verdict === "approved" || d.verdict === "rejected")
    && (d.campaign_id === null || typeof d.campaign_id === "string")
    && Array.isArray(d.detail);
}

export function parseLog(text: string | null): Decision[] {
  try {
    const v: unknown = JSON.parse(text ?? "[]");
    return Array.isArray(v) ? v.filter(isDecision) : [];
  } catch {
    return [];
  }
}

export function readLog(store: Store | null): Decision[] {
  try {
    return parseLog(store?.getItem(KEY) ?? null);
  } catch {
    return [];
  }
}

// Newest first. saved is false when the browser refused the write; the caller must say so.
export function addDecision(store: Store | null, d: Decision): { log: Decision[]; saved: boolean } {
  const log = [d, ...readLog(store)];
  try {
    if (!store) return { log, saved: false };
    store.setItem(KEY, JSON.stringify(log));
    return { log, saved: true };
  } catch {
    return { log, saved: false };
  }
}

// window.localStorage itself can throw when storage is blocked.
export function browserStore(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

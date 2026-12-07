"use client";
import { useState } from "react";
import type { AiResponse } from "@/lib/ai";

export type AiState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "verified"; response: AiResponse }
  | { kind: "unavailable"; reason: string }
  | { kind: "failed" };

// Calls the server route; the server rebuilds the evidence bundle, so only a month and a task are sent.
export function useAi(month: string, task: "contributors" | "draft" | "experiment") {
  const [state, setState] = useState<AiState>({ kind: "idle" });

  async function run(): Promise<AiResponse | null> {
    setState({ kind: "loading" });
    try {
      const res = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ month, task }) });
      const json = (await res.json()) as { status: string; response?: AiResponse; reason?: string };
      if (json.status === "verified" && json.response) {
        setState({ kind: "verified", response: json.response });
        return json.response;
      }
      setState(json.status === "failed" ? { kind: "failed" } : { kind: "unavailable", reason: json.reason ?? "AI is unavailable." });
    } catch {
      setState({ kind: "unavailable", reason: "Could not reach the AI service." });
    }
    return null;
  }
  return { state, run };
}

// Shown under any AI-assisted block when AI did not produce a usable result. The deterministic version stays on screen.
export function AiNotice({ state }: { state: AiState }) {
  if (state.kind === "loading") return <p role="status" className="text-sm text-slate-600">Asking the model, then checking every number…</p>;
  if (state.kind === "unavailable") return <p role="status" className="text-sm text-amber-900">AI unavailable: {state.reason} The calculated version above is unchanged.</p>;
  if (state.kind === "failed") return <p role="status" className="text-sm text-amber-900">Verification failed: the model&apos;s numbers did not match the data after one retry, so its text is not shown. The calculated version is unchanged.</p>;
  return null;
}

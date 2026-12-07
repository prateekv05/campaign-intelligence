import { describe, expect, it } from "vitest";
import { addDecision, newDecision, parseLog, readLog, type Store } from "./log";

const input = { kind: "experiment" as const, verdict: "approved" as const, reason: " Client agreed ", month: "2026-11", campaign_id: "c1", title: "T", detail: ["d"] };
const memory = (): Store => {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
};

describe("newDecision", () => {
  it("trims the reason and stamps id and time", () => {
    const d = newDecision(input, new Date("2026-12-07T10:00:00Z"))!;
    expect(d.reason).toBe("Client agreed");
    expect(d.created_at).toBe("2026-12-07T10:00:00.000Z");
    expect(d.id).toBeTruthy();
  });
  it("refuses a blank reason", () => {
    expect(newDecision({ ...input, reason: "  " })).toBeNull();
  });
});

describe("decision log storage", () => {
  it("saves newest first and reads back", () => {
    const s = memory();
    addDecision(s, newDecision({ ...input, title: "first" })!);
    const res = addDecision(s, newDecision({ ...input, title: "second" })!);
    expect(res.saved).toBe(true);
    expect(readLog(s).map((d) => d.title)).toEqual(["second", "first"]);
  });

  it("reports a failed write instead of throwing", () => {
    const s: Store = { getItem: () => null, setItem: () => { throw new Error("quota"); } };
    expect(addDecision(s, newDecision(input)!).saved).toBe(false);
  });

  it("reads an empty log when storage throws or is missing", () => {
    expect(readLog({ getItem: () => { throw new Error("blocked"); }, setItem: () => {} })).toEqual([]);
    expect(readLog(null)).toEqual([]);
  });

  it("ignores corrupt or foreign data", () => {
    expect(parseLog("{not json")).toEqual([]);
    expect(parseLog('{"a":1}')).toEqual([]);
    expect(parseLog('[null, {"title":1}]')).toEqual([]);
  });
});

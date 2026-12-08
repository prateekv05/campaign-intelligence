import { describe, expect, it } from "vitest";
import { buildBundle, type EvidenceBundle } from "./bundle";
import { generate } from "./generate";
import { runTask } from "./pipeline";
import { providerFromEnv, type LlmProvider } from "./provider";
import { parseResponse, type AiResponse } from "./schema";
import { extractNumbers, verify } from "./verifier";
import { createContext } from "@/lib/metrics";
import { buildWhy } from "@/lib/why";
import type { Dataset } from "@/lib/data/types";

// Hand-made bundle: every number the model may use is listed here.
const bundle: EvidenceBundle = {
  period: "2026-11", comparison_period: "2026-10", note: "", shares_available: true, small_sample: [], unknowns: [],
  campaigns: { C3: { name: "Meta Lead Forms 2", channel: "Meta Ads" } }, channels: {}, opportunities: [], funnel_moves: [],
  facts: {
    "total.2026-11.cost_per_sale": { label: "Cost per sale", value: 4321.37, unit: "usd", period: "2026-11" },
    "total.2026-10.cost_per_sale": { label: "Cost per sale", value: 3500, unit: "usd", period: "2026-10" },
    "change.cost_per_sale.pct": { label: "Cost per sale, percent change", value: 0.2347, unit: "pct_change" },
    "total.2026-11.leads": { label: "Leads", value: 120, unit: "count", period: "2026-11" },
    "factor.leads_per_qualified.share": { label: "share", value: -0.31, unit: "share" },
  },
};

const good: AiResponse = {
  answer: "Cost per sale was $4,321 in November 2026 against $3,500 in 2026-10, up 23.5%.",
  claims: [{ text: "Leads per qualified lead pushed the other way (31%).", evidence_ids: ["factor.leads_per_qualified.share"], type: "fact" }],
  unknowns: [], next_step: "Review the 120 leads.",
};

describe("verifier", () => {
  it("accepts numbers that match bundle values, allowing display rounding", () => {
    expect(verify(good, bundle)).toEqual({ ok: true, problems: [] });
  });

  it("rejects an invented number", () => {
    const r = verify({ ...good, answer: "Cost per sale was $4,999 in November 2026." }, bundle);
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain("$4,999");
  });

  it("rejects a number that rounds wrongly", () => {
    expect(verify({ ...good, answer: "Cost per sale was $4,322." }, bundle).ok).toBe(false);
    expect(verify({ ...good, answer: "It rose 23.4%." }, bundle).ok).toBe(false);
  });

  it("rejects an invented number inside a claim, next step or unknown", () => {
    expect(verify({ ...good, claims: [{ text: "Leads fell 40%.", evidence_ids: [], type: "possible_explanation" }] }, bundle).ok).toBe(false);
    expect(verify({ ...good, next_step: "Test 7 keywords." }, bundle).ok).toBe(false);
    expect(verify({ ...good, unknowns: ["About 15 leads are missing."] }, bundle).ok).toBe(false);
  });

  it("does not let a percent match a count, or a count match a percent", () => {
    expect(verify({ ...good, answer: "There were 120% leads." }, bundle).ok).toBe(false);
    expect(verify({ ...good, answer: "It rose 23." }, bundle).ok).toBe(false);
  });

  it("ignores period labels, campaign names and ids when extracting numbers", () => {
    const text = "In November 2026 (2026-11), Meta Lead Forms 2 and total.2026-11.leads, campaign C3.";
    expect(extractNumbers(text, bundle)).toEqual([]);
  });

  it("rejects an evidence id that is not in the bundle, and a fact with no evidence", () => {
    expect(verify({ ...good, claims: [{ text: "x", evidence_ids: ["total.2026-11.made_up"], type: "fact" }] }, bundle).ok).toBe(false);
    expect(verify({ ...good, claims: [{ text: "x", evidence_ids: [], type: "fact" }] }, bundle).ok).toBe(false);
  });

  it("rejects causal wording", () => {
    expect(verify({ ...good, answer: "Higher bids caused the increase." }, bundle).ok).toBe(false);
    expect(verify({ ...good, answer: "Leads per qualified lead contributed to it." }, bundle).ok).toBe(true);
  });

  it("never matches a null (unavailable) fact", () => {
    const b = { ...bundle, facts: { x: { label: "x", value: null, unit: "count" as const } } };
    expect(verify({ ...good, answer: "There were 0 leads." }, b).ok).toBe(false);
  });
});

describe("parseResponse", () => {
  it("accepts valid JSON, with or without a code fence", () => {
    expect(parseResponse(JSON.stringify(good)).ok).toBe(true);
    expect(parseResponse("```json\n" + JSON.stringify(good) + "\n```").ok).toBe(true);
  });
  it("rejects bad JSON, missing fields and bad claim types", () => {
    expect(parseResponse("not json").ok).toBe(false);
    expect(parseResponse(JSON.stringify({ ...good, claims: "x" })).ok).toBe(false);
    expect(parseResponse(JSON.stringify({ ...good, claims: [{ text: "a", evidence_ids: [], type: "guess" }] })).ok).toBe(false);
    expect(parseResponse(JSON.stringify({ ...good, answer: "" })).ok).toBe(false);
  });
});

// A fake provider replays canned replies and records the prompts it was sent. No network.
function fake(replies: (string | Error)[]): LlmProvider & { prompts: string[] } {
  const prompts: string[] = [];
  return {
    name: "fake", prompts,
    async complete({ user }) {
      prompts.push(user);
      const r = replies[Math.min(prompts.length - 1, replies.length - 1)];
      if (r instanceof Error) throw r;
      return r ?? "";
    },
  };
}
const bad = JSON.stringify({ ...good, answer: "Cost per sale was $9,999." });

describe("generate", () => {
  it("returns a verified response on the first good reply", async () => {
    const p = fake([JSON.stringify(good)]);
    const r = await generate("contributors", bundle, p);
    expect(r).toMatchObject({ status: "verified", attempts: 1 });
    expect(p.prompts).toHaveLength(1);
    // the cited facts travel with the answer, so the screen can show each claim's source value
    expect(r.status === "verified" && Object.keys(r.cited)).toEqual(["factor.leads_per_qualified.share"]);
  });

  it("retries once with the rejection reasons, then accepts a corrected reply", async () => {
    const p = fake([bad, JSON.stringify(good)]);
    const r = await generate("draft", bundle, p);
    expect(r).toMatchObject({ status: "verified", attempts: 2 });
    expect(p.prompts[1]).toContain("$9,999");
  });

  it("falls back after two failures and never calls a third time", async () => {
    const p = fake([bad]);
    const r = await generate("draft", bundle, p);
    expect(r.status).toBe("failed");
    expect(p.prompts).toHaveLength(2);
  });

  it("treats invalid JSON as a failure to retry", async () => {
    const r = await generate("draft", bundle, fake(["nope", "still nope"]));
    expect(r).toEqual({ status: "failed", problems: ["response is not valid JSON"] });
  });

  it("reports unavailable with no provider, or when the provider throws", async () => {
    expect((await generate("draft", bundle, null)).status).toBe("unavailable");
    expect((await generate("draft", bundle, fake([new Error("boom")]))).status).toBe("unavailable");
  });

  it("puts the bundle in the prompt and no raw rows", async () => {
    const p = fake([JSON.stringify(good)]);
    await generate("experiment", bundle, p, { experiment_campaign: { id: "C3", name: "Meta Lead Forms 2" } });
    expect(p.prompts[0]).toContain("total.2026-11.cost_per_sale");
    expect(p.prompts[0]).toContain("experiment_campaign");
  });
});

describe("providerFromEnv", () => {
  it("is null without a model or key, or with an unknown provider", () => {
    expect(providerFromEnv({})).toBeNull();
    expect(providerFromEnv({ LLM_MODEL: "m" })).toBeNull();
    expect(providerFromEnv({ LLM_PROVIDER: "other", LLM_MODEL: "m", LLM_API_KEY: "k" })).toBeNull();
    expect(providerFromEnv({ LLM_MODEL: "m", LLM_API_KEY: "k" })?.name).toBe("anthropic:m");
  });
});

describe("buildBundle", () => {
  it("gives every number an id, including precomputed changes, and withholds nothing it cannot compute", () => {
    const d: Dataset = {
      campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
      adSpend: [{ date: "2026-10-05", campaign_id: "C1", spend: 1000 }, { date: "2026-11-05", campaign_id: "C1", spend: 1500 }],
      sessions: [], leads: [], appointments: [], sales: [], inventory: [{ month: "2026-11", model: "Compact SUV", units_available: 12 }],
    };
    const ctx = createContext(d);
    const b = buildBundle(buildWhy(ctx, "2026-11"), ctx);
    expect(b.facts["total.2026-11.spend"]?.value).toBe(1500);
    expect(b.facts["change.spend.diff"]?.value).toBe(500);
    expect(b.facts["change.spend.pct"]?.value).toBeCloseTo(0.5);
    expect(b.facts["total.2026-11.cost_per_sale"]?.value).toBeNull(); // zero sales: not available, never 0
    expect(b.facts["campaign.C1.spend_change"]?.value).toBe(500);
    expect(b.facts["inventory.2026-11.compact_suv"]?.value).toBe(12);
    expect(b.facts["channel.google_ads.spend_change"]?.value).toBe(500);
    expect(b.facts["channel.google_ads.spend_change_pct"]?.value).toBeCloseTo(0.5);
    expect(b.facts["vehicles_sold.2026-11"]?.value).toBe(0);
    expect(JSON.stringify(b)).not.toContain("lead_id");
  });
});

describe("buildBundle opportunities", () => {
  it("gives every opportunity source number an id the verifier can find", () => {
    const d: Dataset = {
      campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
      adSpend: [{ date: "2026-10-05", campaign_id: "C1", spend: 1000 }, { date: "2026-11-05", campaign_id: "C1", spend: 2000 }],
      sessions: [], appointments: [], sales: [], inventory: [],
      leads: ["2026-10", "2026-11"].flatMap((m) => Array.from({ length: 10 }, (_, i) => ({
        lead_id: `${m}-${i}`, created_date: `${m}-10`, campaign_id: "C1", model_interest: "SUV", status: "qualified" as const,
      }))),
    };
    const ctx = createContext(d);
    const b = buildBundle(buildWhy(ctx, "2026-11"), ctx);
    expect(b.opportunities.map((o) => o.subject)).toEqual(["Brand"]); // $100 -> $200 per qualified lead
    for (const id of b.opportunities.flatMap((o) => o.evidence_ids)) expect(b.facts[id]).toBeDefined();
    expect(b.facts["opportunity.1.change"]?.value).toBeCloseTo(1);
  });
});

describe("ask task", () => {
  const d: Dataset = {
    campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
    adSpend: [{ date: "2026-10-05", campaign_id: "C1", spend: 1000 }, { date: "2026-11-05", campaign_id: "C1", spend: 1500 }],
    sessions: [], leads: [], appointments: [], sales: [], inventory: [],
  };
  const reply = JSON.stringify({ answer: "Spend rose to $1,500.", claims: [], unknowns: [], next_step: "" });

  it("sends the question as data next to the bundle, never the raw rows", async () => {
    const p = fake([reply]);
    const r = await runTask(createContext(d), "ask", "2026-11", p, "What was spend?");
    expect(r.status).toBe("verified");
    expect(p.prompts[0]).toContain('"question":"What was spend?"');
    expect(p.prompts[0]).toContain("total.2026-11.spend");
  });

  it("rejects an invented number in an answer to a question", async () => {
    const wrong = JSON.stringify({ answer: "Spend rose to $1,777.", claims: [], unknowns: [], next_step: "" });
    const r = await runTask(createContext(d), "ask", "2026-11", fake([wrong]), "What was spend?");
    expect(r.status).toBe("failed");
  });
});

describe("buildBundle gross profit", () => {
  const d: Dataset = {
    campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
    adSpend: [{ date: "2026-10-05", campaign_id: "C1", spend: 1000 }, { date: "2026-11-05", campaign_id: "C1", spend: 1000 }],
    sessions: [], appointments: [], inventory: [],
    leads: [{ lead_id: "L1", created_date: "2026-10-02", campaign_id: "C1", model_interest: "SUV", status: "qualified" }],
    sales: [
      { sale_id: "S1", sale_date: "2026-10-10", lead_id: "L1", model: "SUV", gross_profit: 2000 },
      { sale_id: "S2", sale_date: "2026-11-10", lead_id: "L1", model: "SUV", gross_profit: 2600 },
      { sale_id: "S3", sale_date: "2026-11-12", lead_id: null, model: "SUV", gross_profit: 900 },
    ],
  };
  const ctx = createContext(d);
  const b = buildBundle(buildWhy(ctx, "2026-11"), ctx);

  it("carries the values, their changes and the unattributed amount", () => {
    expect(b.facts["total.2026-11.attributed_gross_profit"]).toMatchObject({ value: 2600, unit: "usd" });
    expect(b.facts["change.attributed_gross_profit.diff"]?.value).toBe(600);
    expect(b.facts["change.gross_profit_per_ad_dollar.pct"]?.value).toBeCloseTo(0.3);
    expect(b.facts["channel.google_ads.2026-11.gross_profit_per_sale"]?.value).toBe(2600);
    expect(b.facts["campaign.C1.2026-11.gross_profit_per_ad_dollar"]?.value).toBeCloseTo(2.6);
    expect(b.facts["unattributed.2026-11.gross_profit"]?.value).toBe(900);
  });
  it("flags channel and campaign gross profit built on under 10 sales", () => {
    expect(b.small_sample).toContain("channel.google_ads.2026-11.gross_profit_per_sale");
    expect(b.small_sample).toContain("campaign.C1.2026-11.gross_profit_per_ad_dollar");
  });
  it("lets the verifier accept quoted gross profit and reject an invented one", () => {
    const base: AiResponse = { answer: "Attributed gross profit was $2,600, $2.60 per ad dollar.", claims: [], unknowns: [], next_step: "" };
    expect(verify(base, b).ok).toBe(true);
    expect(verify({ ...base, answer: "Attributed gross profit was $2,750." }, b).ok).toBe(false);
  });
});

describe("buildBundle funnel moves", () => {
  const leads = (m: string, qualified: number) => Array.from({ length: 20 }, (_, i) => ({
    lead_id: `${m}-${i}`, created_date: `${m}-10`, campaign_id: "C1", model_interest: "SUV",
    status: i < qualified ? ("qualified" as const) : ("unqualified" as const),
  }));
  const d: Dataset = {
    campaigns: [{ campaign_id: "C1", campaign_name: "Brand", channel: "Google Ads" }],
    adSpend: [{ date: "2026-10-05", campaign_id: "C1", spend: 1000 }, { date: "2026-11-05", campaign_id: "C1", spend: 1000 }],
    sessions: [], appointments: [], sales: [], inventory: [],
    leads: [...leads("2026-10", 10), ...leads("2026-11", 7)], // qualification 50% -> 35%: -30%
  };
  const ctx = createContext(d);
  const b = buildBundle(buildWhy(ctx, "2026-11"), ctx);

  it("names the step for each scope, with ids the model can cite", () => {
    expect(b.funnel_moves.map((f) => f.scope)).toEqual(["total", "channel.google_ads", "campaign.C1"]);
    expect(b.funnel_moves[0]).toMatchObject({ result: "fell", steps: [{ step: "qualification rate", group: "lead quality" }] });
    for (const id of b.funnel_moves.flatMap((f) => f.evidence_ids)) expect(b.facts[id], id).toBeDefined();
    expect(b.facts["funnel.campaign.C1.qualification_rate.pct"]?.value).toBeCloseTo(-0.3);
  });
  it("lets the verifier accept the fall and the 10-event threshold", () => {
    expect(b.facts["funnel.min_events"]?.value).toBe(10);
    const answer = "Qualification rate fell 30%. Steps with fewer than 10 events are skipped.";
    expect(verify({ answer, claims: [], unknowns: [], next_step: "" }, b).ok).toBe(true);
  });
});

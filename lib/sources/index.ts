import type { LoadResult, ValidationIssue } from "@/lib/data/types";
import { createContext, unlinkedSales } from "@/lib/metrics";

// Where each dataset would come from at a real dealership. Nothing is connected: this only counts the loaded CSVs.

export type SourceId = "ads" | "fees" | "analytics" | "crm" | "dms" | "inventory";
export interface SourceFile { file: string; part?: string; rows: number; first: string | null; last: string | null }
export interface Source { id: SourceId; name: string; files: SourceFile[]; issues: ValidationIssue[] }
export interface JoinGaps {
  leadsNoCampaign: number;
  leadsTotal: number;
  leadsStatusBlank: number;
  salesNotLinked: number;
  salesTotal: number;
  unknownIds: { file: string; count: number }[];
}

// Channels billed as program fees (docs/DATA_SPEC.md). Everything else in ad_spend is an ad platform's.
const FEE_CHANNELS = new Set(["SEO", "Third-Party Listings"]);

function summarize(file: string, rows: number, dates: string[], part?: string): SourceFile {
  const sorted = [...dates].sort(); // ISO dates and months sort as text
  return { file, part, rows, first: sorted[0] ?? null, last: sorted.at(-1) ?? null };
}

export function buildSources({ data, issues, quality }: LoadResult): { sources: Source[]; joins: JoinGaps } {
  const ctx = createContext(data);
  const isFee = (campaignId: string | undefined) => FEE_CHANNELS.has(ctx.campaignChannel.get(campaignId ?? "") ?? "");
  const issuesFor = (...files: string[]) => issues.filter((i) => files.includes(i.file));
  // A file-level issue (no line) concerns both halves of ad_spend; a row issue belongs to one.
  const spendIssues = (fee: boolean) => issuesFor("ad_spend.csv").filter((i) => i.line === null || isFee(i.campaign_id) === fee);
  const spend = (fee: boolean, part: string) => {
    const rows = data.adSpend.filter((r) => isFee(r.campaign_id) === fee);
    return summarize("ad_spend.csv", rows.length, rows.map((r) => r.date), part);
  };
  const dated = (file: string, dates: string[]) => summarize(file, dates.length, dates);

  const sources: Source[] = [
    {
      id: "ads", name: "Ad platforms",
      files: [summarize("campaigns.csv", data.campaigns.length, []), spend(false, "all other channels")],
      issues: [...issuesFor("campaigns.csv"), ...spendIssues(false)],
    },
    { id: "fees", name: "SEO and marketplace invoices", files: [spend(true, "program fees")], issues: spendIssues(true) },
    {
      id: "analytics", name: "Web analytics",
      files: [dated("website_sessions.csv", data.sessions.map((r) => r.date))],
      issues: issuesFor("website_sessions.csv"),
    },
    {
      id: "crm", name: "CRM",
      files: [
        dated("leads.csv", data.leads.map((r) => r.created_date)),
        dated("appointments.csv", data.appointments.map((r) => r.scheduled_date)),
      ],
      issues: issuesFor("leads.csv", "appointments.csv"),
    },
    {
      id: "dms", name: "DMS (dealer management system)",
      files: [dated("vehicle_sales.csv", data.sales.map((r) => r.sale_date))],
      issues: issuesFor("vehicle_sales.csv"),
    },
    {
      id: "inventory", name: "Inventory system",
      files: [dated("inventory.csv", data.inventory.map((r) => r.month))],
      issues: issuesFor("inventory.csv"),
    },
  ];

  const unknown = new Map<string, number>();
  for (const i of issues) if (i.kind === "unknown_id") unknown.set(i.file, (unknown.get(i.file) ?? 0) + 1);

  return {
    sources,
    joins: {
      leadsNoCampaign: quality.leadsUnattributed,
      leadsTotal: quality.leadsTotal,
      leadsStatusBlank: quality.leadsStatusBlank,
      salesNotLinked: unlinkedSales(ctx).length,
      salesTotal: quality.salesTotal,
      unknownIds: [...unknown].map(([file, count]) => ({ file, count })),
    },
  };
}

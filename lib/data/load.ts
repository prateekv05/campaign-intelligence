import { parseCsv, toRecords, type CsvRecord } from "./csv";
import { IssueLog } from "./validate";
import type {
  AdSpend, Appointment, Campaign, Dataset, InventoryRow, Lead, LeadStatus,
  LoadResult, ValidationIssue, VehicleSale, WebsiteSession,
} from "./types";

export const FILES = {
  campaigns: ["campaign_id", "campaign_name", "channel"],
  ad_spend: ["date", "campaign_id", "spend"],
  website_sessions: ["date", "campaign_id", "sessions"],
  leads: ["lead_id", "created_date", "campaign_id", "model_interest", "status"],
  appointments: ["appointment_id", "lead_id", "scheduled_date", "showed"],
  vehicle_sales: ["sale_id", "sale_date", "lead_id", "model", "gross_profit"],
  inventory: ["month", "model", "units_available"],
} as const;
type FileName = keyof typeof FILES;

// Reads one file's text into records, reporting a missing file or columns instead of throwing.
function read(name: FileName, texts: Partial<Record<FileName, string>>, log: IssueLog): CsvRecord[] {
  const text = texts[name];
  if (text === undefined) {
    log.add(null, "missing_file", `${name}.csv not found`, "excluded");
    return [];
  }
  const { header, records } = toRecords(parseCsv(text));
  const missing = FILES[name].filter((c) => !header.includes(c));
  if (missing.length > 0) {
    log.add(null, "missing_column", `missing column(s): ${missing.join(", ")}`, "excluded");
    return [];
  }
  return records;
}

const blankToNull = (v: string | undefined) => (v === undefined || v === "" ? null : v);

export function loadFromTexts(texts: Partial<Record<FileName, string>>): LoadResult {
  const issues: ValidationIssue[] = [];
  const logFor = (n: FileName) => { const l = new IssueLog(`${n}.csv`); return { l, done: () => issues.push(...l.issues) }; };

  // campaigns
  const c = logFor("campaigns");
  const campaigns: Campaign[] = [];
  const seenCampaign = new Set<string>();
  for (const r of read("campaigns", texts, c.l)) {
    const id = c.l.required(r, "campaign_id");
    if (!id) continue;
    const row = c.l.unique(r, id, seenCampaign, {
      campaign_id: id, campaign_name: r.values.campaign_name ?? "", channel: r.values.channel ?? "",
    });
    if (row) campaigns.push(row);
  }
  c.done();
  const campaignIds = new Set(campaigns.map((x) => x.campaign_id));

  // Unknown campaign ids are kept (they simply match no campaign scope) but reported.
  const checkCampaign = (l: IssueLog, r: CsvRecord, id: string) => {
    if (!campaignIds.has(id)) l.add(r, "unknown_id", `campaign_id ${id} is not in campaigns.csv`, "kept");
  };

  // ad_spend
  const a = logFor("ad_spend");
  const adSpend: AdSpend[] = [];
  const seenSpend = new Set<string>();
  for (const r of read("ad_spend", texts, a.l)) {
    const date = a.l.date(r, "date");
    const id = a.l.required(r, "campaign_id");
    const spend = a.l.number(r, "spend");
    if (date === null || id === null || spend === null) continue;
    const row = a.l.unique(r, `${date}|${id}`, seenSpend, { date, campaign_id: id, spend });
    if (!row) continue;
    checkCampaign(a.l, r, id);
    adSpend.push(row);
  }
  a.done();

  // website_sessions
  const w = logFor("website_sessions");
  const sessions: WebsiteSession[] = [];
  const seenSessions = new Set<string>();
  for (const r of read("website_sessions", texts, w.l)) {
    const date = w.l.date(r, "date");
    const id = w.l.required(r, "campaign_id");
    const n = w.l.number(r, "sessions");
    if (date === null || id === null || n === null) continue;
    const row = w.l.unique(r, `${date}|${id}`, seenSessions, { date, campaign_id: id, sessions: n });
    if (!row) continue;
    checkCampaign(w.l, r, id);
    sessions.push(row);
  }
  w.done();

  // leads: blank campaign = unattributed (valid); blank status = not recorded (valid)
  const ld = logFor("leads");
  const leads: Lead[] = [];
  const seenLead = new Set<string>();
  for (const r of read("leads", texts, ld.l)) {
    const id = ld.l.required(r, "lead_id");
    const created = ld.l.date(r, "created_date");
    if (id === null || created === null) continue;
    const campaign = blankToNull(r.values.campaign_id);
    const rawStatus = r.values.status ?? "";
    let status: LeadStatus = null;
    if (rawStatus === "qualified" || rawStatus === "unqualified") status = rawStatus;
    else if (rawStatus !== "") {
      ld.l.add(r, "bad_value", `status "${rawStatus}" is not qualified/unqualified/blank; treated as not recorded`, "kept");
    }
    const row = ld.l.unique(r, id, seenLead, {
      lead_id: id, created_date: created, campaign_id: campaign,
      model_interest: r.values.model_interest ?? "", status,
    });
    if (!row) continue;
    if (campaign !== null) checkCampaign(ld.l, r, campaign);
    leads.push(row);
  }
  ld.done();

  // appointments
  const ap = logFor("appointments");
  const appointments: Appointment[] = [];
  const seenAppt = new Set<string>();
  for (const r of read("appointments", texts, ap.l)) {
    const id = ap.l.required(r, "appointment_id");
    const leadId = ap.l.required(r, "lead_id");
    const date = ap.l.date(r, "scheduled_date");
    const showed = r.values.showed;
    if (showed !== "0" && showed !== "1") {
      ap.l.add(r, "bad_value", `showed "${showed}" must be 0 or 1`, "excluded");
      continue;
    }
    if (id === null || leadId === null || date === null) continue;
    const row = ap.l.unique(r, id, seenAppt, { appointment_id: id, lead_id: leadId, scheduled_date: date, showed: showed === "1" });
    if (!row) continue;
    if (!seenLead.has(leadId)) ap.l.add(r, "unknown_id", `lead_id ${leadId} is not in leads.csv`, "kept");
    appointments.push(row);
  }
  ap.done();

  // vehicle_sales: blank lead_id = walk-in or unmatched (valid)
  const vs = logFor("vehicle_sales");
  const sales: VehicleSale[] = [];
  const seenSale = new Set<string>();
  for (const r of read("vehicle_sales", texts, vs.l)) {
    const id = vs.l.required(r, "sale_id");
    const date = vs.l.date(r, "sale_date");
    const profit = vs.l.number(r, "gross_profit");
    if (id === null || date === null || profit === null) continue;
    const leadId = blankToNull(r.values.lead_id);
    const row = vs.l.unique(r, id, seenSale, { sale_id: id, sale_date: date, lead_id: leadId, model: r.values.model ?? "", gross_profit: profit });
    if (!row) continue;
    if (leadId !== null && !seenLead.has(leadId)) vs.l.add(r, "unknown_id", `lead_id ${leadId} is not in leads.csv`, "kept");
    sales.push(row);
  }
  vs.done();

  // inventory
  const iv = logFor("inventory");
  const inventory: InventoryRow[] = [];
  const seenInv = new Set<string>();
  for (const r of read("inventory", texts, iv.l)) {
    const month = iv.l.month(r, "month");
    const model = iv.l.required(r, "model");
    const units = iv.l.number(r, "units_available");
    if (month === null || model === null || units === null) continue;
    const row = iv.l.unique(r, `${month}|${model}`, seenInv, { month, model, units_available: units });
    if (row) inventory.push(row);
  }
  iv.done();

  const data: Dataset = { campaigns, adSpend, sessions, leads, appointments, sales, inventory };
  return {
    data,
    issues,
    quality: {
      leadsTotal: leads.length,
      leadsUnattributed: leads.filter((l) => l.campaign_id === null).length,
      leadsStatusBlank: leads.filter((l) => l.status === null).length,
      salesTotal: sales.length,
      salesUnattributed: sales.filter((s) => s.lead_id === null).length,
    },
  };
}

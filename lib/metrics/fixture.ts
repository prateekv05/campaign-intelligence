import type { Dataset } from "@/lib/data/types";

// Hand-made data used by tests. Every expected number in the tests is worked out from these rows by hand.
export const fixture: Dataset = {
  campaigns: [
    { campaign_id: "C1", campaign_name: "Brand", channel: "Google" },
    { campaign_id: "C2", campaign_name: "Social", channel: "Meta" },
    { campaign_id: "C3", campaign_name: "Idle", channel: "Meta" },
  ],
  adSpend: [
    { date: "2026-11-01", campaign_id: "C1", spend: 100 },
    { date: "2026-11-15", campaign_id: "C1", spend: 50 },
    { date: "2026-11-02", campaign_id: "C2", spend: 200 },
    { date: "2026-10-31", campaign_id: "C1", spend: 999 }, // other month
  ],
  sessions: [],
  leads: [
    { lead_id: "L1", created_date: "2026-11-02", campaign_id: "C1", model_interest: "SUV", status: "qualified" },
    { lead_id: "L2", created_date: "2026-11-03", campaign_id: "C1", model_interest: "SUV", status: "unqualified" },
    { lead_id: "L3", created_date: "2026-11-04", campaign_id: "C1", model_interest: "SUV", status: null },
    { lead_id: "L4", created_date: "2026-11-05", campaign_id: "C2", model_interest: "Sedan", status: "qualified" },
    { lead_id: "L5", created_date: "2026-11-06", campaign_id: null, model_interest: "Sedan", status: "qualified" },
    { lead_id: "L6", created_date: "2026-10-30", campaign_id: "C1", model_interest: "SUV", status: "qualified" },
  ],
  appointments: [
    { appointment_id: "A1", lead_id: "L1", scheduled_date: "2026-11-05", showed: true },
    { appointment_id: "A2", lead_id: "L4", scheduled_date: "2026-11-06", showed: false },
    { appointment_id: "A3", lead_id: "L6", scheduled_date: "2026-11-03", showed: true }, // lead created in Oct
    { appointment_id: "A4", lead_id: "L5", scheduled_date: "2026-11-03", showed: true }, // unattributed lead
    { appointment_id: "A5", lead_id: "L1", scheduled_date: "2026-12-01", showed: true }, // other month
  ],
  sales: [
    { sale_id: "S1", sale_date: "2026-11-10", lead_id: "L1", model: "SUV", gross_profit: 1000 },
    { sale_id: "S2", sale_date: "2026-11-12", lead_id: "L6", model: "SUV", gross_profit: 1000 },
    { sale_id: "S3", sale_date: "2026-11-15", lead_id: null, model: "SUV", gross_profit: 1000 }, // walk-in/unmatched
    { sale_id: "S4", sale_date: "2026-11-15", lead_id: "L5", model: "Sedan", gross_profit: 1000 }, // unattributed lead
    { sale_id: "S5", sale_date: "2026-12-01", lead_id: "L4", model: "Sedan", gross_profit: 1000 }, // other month
  ],
  inventory: [],
};

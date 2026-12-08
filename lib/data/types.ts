export type LeadStatus = "qualified" | "unqualified" | null; // null = not recorded, NOT unqualified

export interface Campaign { campaign_id: string; campaign_name: string; channel: string }
export interface AdSpend { date: string; campaign_id: string; spend: number }
export interface WebsiteSession { date: string; campaign_id: string; sessions: number }
export interface Lead {
  lead_id: string;
  created_date: string;
  campaign_id: string | null; // null = unattributed
  model_interest: string;
  status: LeadStatus;
}
export interface Appointment { appointment_id: string; lead_id: string; scheduled_date: string; showed: boolean }
export interface VehicleSale {
  sale_id: string;
  sale_date: string;
  lead_id: string | null; // null = walk-in or unmatched; we cannot tell which
  model: string;
  gross_profit: number;
}
export interface InventoryRow { month: string; model: string; units_available: number }

export interface Dataset {
  campaigns: Campaign[];
  adSpend: AdSpend[];
  sessions: WebsiteSession[];
  leads: Lead[];
  appointments: Appointment[];
  sales: VehicleSale[];
  inventory: InventoryRow[];
}

export type IssueKind =
  | "missing_file" | "missing_column" | "bad_date" | "bad_number" | "negative_value"
  | "bad_value" | "duplicate_key" | "unknown_id";

export interface ValidationIssue {
  file: string;
  line: number | null; // 1-based line in the CSV file (header = 1); null for file-level issues
  kind: IssueKind;
  message: string;
  action: "kept" | "excluded"; // we never drop silently
  campaign_id?: string; // the row's campaign, when it has one
}

// Counts the product must show (docs/DATA_SPEC.md caveats).
export interface DataQuality {
  leadsTotal: number;
  leadsUnattributed: number;
  leadsStatusBlank: number;
  salesTotal: number;
  salesUnattributed: number;
}

export interface LoadResult { data: Dataset; issues: ValidationIssue[]; quality: DataQuality }

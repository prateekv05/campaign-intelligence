import type { CsvRecord } from "./csv";
import type { IssueKind, ValidationIssue } from "./types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

export function isValidDate(s: string): boolean {
  if (!ISO_DATE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; // rejects 2026-02-31
}

export function isValidMonth(s: string): boolean {
  if (!ISO_MONTH.test(s)) return false;
  const m = Number(s.slice(5));
  return m >= 1 && m <= 12;
}

// Collects issues for one file so parsers stay short.
export class IssueLog {
  readonly issues: ValidationIssue[] = [];
  constructor(private readonly file: string) {}

  add(rec: CsvRecord | null, kind: IssueKind, message: string, action: "kept" | "excluded") {
    const campaign_id = rec?.values.campaign_id || undefined;
    this.issues.push({ file: this.file, line: rec?.line ?? null, kind, message, action, campaign_id });
  }

  date(rec: CsvRecord, col: string): string | null {
    const v = rec.values[col] ?? "";
    if (isValidDate(v)) return v;
    this.add(rec, "bad_date", `${col} "${v}" is not a valid YYYY-MM-DD date`, "excluded");
    return null;
  }

  month(rec: CsvRecord, col: string): string | null {
    const v = rec.values[col] ?? "";
    if (isValidMonth(v)) return v;
    this.add(rec, "bad_date", `${col} "${v}" is not a valid YYYY-MM month`, "excluded");
    return null;
  }

  // Non-negative number. Negative or non-numeric values exclude the row.
  number(rec: CsvRecord, col: string): number | null {
    const v = rec.values[col] ?? "";
    const n = v === "" ? NaN : Number(v);
    if (!Number.isFinite(n)) {
      this.add(rec, "bad_number", `${col} "${v}" is not a number`, "excluded");
      return null;
    }
    if (n < 0) {
      this.add(rec, "negative_value", `${col} is negative (${n})`, "excluded");
      return null;
    }
    return n;
  }

  required(rec: CsvRecord, col: string): string | null {
    const v = rec.values[col] ?? "";
    if (v !== "") return v;
    this.add(rec, "bad_value", `${col} is blank`, "excluded");
    return null;
  }

  // Keeps the first row for a key; later duplicates are excluded and reported.
  unique<T>(rec: CsvRecord, key: string, seen: Set<string>, row: T): T | null {
    if (seen.has(key)) {
      this.add(rec, "duplicate_key", `duplicate key ${key}; first occurrence kept`, "excluded");
      return null;
    }
    seen.add(key);
    return row;
  }
}

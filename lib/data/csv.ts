// Minimal RFC 4180 parser (quoted fields, escaped quotes, CRLF). Kept in-house to avoid a dependency.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else field += c;
  }
  if (field !== "" || row.length > 0) { row.push(field); rows.push(row); }
  return rows.filter((r) => !(r.length === 1 && r[0] === "")); // skip blank lines
}

export interface CsvRecord { line: number; values: Record<string, string> }

// Returns records keyed by header. Line numbers refer to the physical file (header = line 1).
export function toRecords(rows: string[][]): { header: string[]; records: CsvRecord[] } {
  const [header = [], ...rest] = rows;
  const records = rest.map((r, i) => ({
    line: i + 2,
    values: Object.fromEntries(header.map((h, j) => [h.trim(), (r[j] ?? "").trim()])),
  }));
  return { header: header.map((h) => h.trim()), records };
}

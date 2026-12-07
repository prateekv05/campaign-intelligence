import { describe, expect, it } from "vitest";
import { parseCsv, toRecords } from "./csv";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, CRLF and blank lines", () => {
    const rows = parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n1,2');
    expect(rows).toEqual([["a", "b"], ["x, y", 'say "hi"'], ["1", "2"]]);
  });
  it("keeps empty fields", () => {
    expect(parseCsv("a,b,c\n1,,3")[1]).toEqual(["1", "", "3"]);
  });
  it("reports physical line numbers (header = 1)", () => {
    const { records } = toRecords(parseCsv("a\nx\ny"));
    expect(records.map((r) => r.line)).toEqual([2, 3]);
  });
});

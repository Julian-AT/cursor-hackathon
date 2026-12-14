import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/judging/csv";

describe("toCsv", () => {
  it("joins rows with CRLF and quotes only what needs it", () => {
    expect(toCsv([["a", 1, null], ["b,c", 'say "hi"', "x\ny"]])).toBe('a,1,\r\n"b,c","say ""hi""","x\ny"\r\n');
  });

  it("neutralises cells a spreadsheet would run as a formula", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "+1", "-2", "@cmd", " =trim"]])).toBe(`"'=HYPERLINK(""x"")",'+1,'-2,'@cmd,' =trim\r\n`);
  });

  it("leaves numbers alone, even negative ones", () => {
    expect(toCsv([[-2.5, 0]])).toBe("-2.5,0\r\n");
  });
});

describe("toCsv with semicolon spreadsheets", () => {
  it("quotes cells with semicolons, which some locales use as the delimiter", () => {
    expect(toCsv([["Team;=1+1;end"]])).toBe('"Team;=1+1;end"\r\n');
  });
});

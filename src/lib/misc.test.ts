import { describe, expect, it } from "vitest";
import { csvField, toCsv } from "./csv";
import { dollarsToCents } from "./format";
import { niceTicks } from "./ticks";
import { totalViewsByDay } from "./timeline";
import { campaignForm, clipInput } from "./validation";

describe("dollarsToCents", () => {
  it.each([
    ["1.50", 150],
    ["$1,250", 125_000],
    ["0.8", 80],
    [" 12 ", 1_200],
  ])("%s -> %i cents", (input, cents) => {
    expect(dollarsToCents(input)).toBe(cents);
  });

  it("rejects amounts that aren't money", () => {
    expect(dollarsToCents("1.234")).toBeNull();
    expect(dollarsToCents("-5")).toBeNull();
    expect(dollarsToCents("abc")).toBeNull();
  });
});

describe("csv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvField('He said "wow", then left')).toBe('"He said ""wow"", then left"');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
  });

  it("defuses spreadsheet formulas in text", () => {
    expect(csvField("=HYPERLINK(\"http://evil\")")).toBe("\"'=HYPERLINK(\"\"http://evil\"\")\"");
    expect(csvField(-5)).toBe("-5");
  });

  it("builds a full file with CRLF line endings", () => {
    expect(toCsv(["a", "b"], [[1, null]])).toBe("a,b\r\n1,\r\n");
  });
});

describe("totalViewsByDay", () => {
  const now = new Date("2026-12-10T15:00:00Z");
  const at = (iso: string) => new Date(iso);

  it("carries each clip's latest count forward and adds clips together", () => {
    const points = totalViewsByDay(
      [
        { clipId: 1, views: 100, recordedAt: at("2026-12-08T10:00:00Z") },
        { clipId: 1, views: 500, recordedAt: at("2026-12-09T10:00:00Z") },
        { clipId: 2, views: 50, recordedAt: at("2026-12-09T23:59:00Z") },
        { clipId: 1, views: 450, recordedAt: at("2026-12-10T09:00:00Z") }, // bot views removed
      ],
      4,
      now,
    );
    expect(points.map((p) => p.totalViews)).toEqual([0, 100, 550, 500]);
    expect(points[0].day.toISOString()).toBe("2026-12-07T00:00:00.000Z");
  });

  it("counts snapshots from before the window", () => {
    const points = totalViewsByDay([{ clipId: 1, views: 900, recordedAt: at("2026-11-01T00:00:00Z") }], 2, now);
    expect(points.map((p) => p.totalViews)).toEqual([900, 900]);
  });
});

describe("validation", () => {
  it("turns a typed campaign form into cents", () => {
    const parsed = campaignForm.parse({
      name: " Season 3 ",
      creator: "Nova",
      rate: "$1.50",
      minViews: "10,000",
      maxPayout: "300",
      budget: "",
    });
    expect(parsed).toEqual({
      name: "Season 3",
      creator: "Nova",
      rateCentsPer1k: 150,
      minViews: 10_000,
      maxPayoutCents: 30_000,
      budgetCents: null,
    });
  });

  it("rejects a zero rate", () => {
    const r = campaignForm.safeParse({ name: "a", creator: "b", rate: "0", minViews: "", maxPayout: "", budget: "" });
    expect(r.success).toBe(false);
  });

  it("detects the platform and cleans the link of a clip", () => {
    const parsed = clipInput.parse({
      campaignId: "3",
      title: "Clutch",
      url: "https://www.tiktok.com/@a/video/9?lang=en",
      postedAt: "2026-12-01",
    });
    expect(parsed).toMatchObject({ campaignId: 3, platform: "tiktok", url: "https://tiktok.com/@a/video/9", views: 0 });
  });

  it("rejects links from unsupported sites", () => {
    const r = clipInput.safeParse({ campaignId: 1, title: "x", url: "https://example.com", postedAt: "2026-12-01" });
    expect(r.success).toBe(false);
    if (!r.success) expect(r.error.issues[0].path).toEqual(["url"]);
  });
});

describe("niceTicks", () => {  it("uses round steps that cover the max", () => {
    expect(niceTicks(2_100_000)).toEqual([0, 500_000, 1_000_000, 1_500_000, 2_000_000, 2_500_000]);
    expect(niceTicks(37)).toEqual([0, 10, 20, 30, 40]);
    expect(niceTicks(0)).toEqual([0, 2, 4, 6, 8, 10]);
  });
});

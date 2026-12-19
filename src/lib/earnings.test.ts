import { describe, expect, it } from "vitest";
import { clipEarnings, isCapped, payoutForViews, sumEarnings, viewsUntilQualified } from "./earnings";

const terms = { rateCentsPer1k: 150, minViews: 10_000, maxPayoutCents: 30_000 };

describe("payoutForViews", () => {
  it("pays nothing below the minimum view count", () => {
    expect(payoutForViews(9_999, terms)).toBe(0);
  });

  it("pays the rate per 1,000 views once a clip qualifies", () => {
    expect(payoutForViews(10_000, terms)).toBe(1_500); // $15.00
    expect(payoutForViews(123_456, terms)).toBe(18_518); // $185.18, rounded down
  });

  it("caps earnings at the per-clip maximum", () => {
    expect(payoutForViews(5_000_000, terms)).toBe(30_000);
  });

  it("has no cap when the campaign doesn't set one", () => {
    expect(payoutForViews(5_000_000, { ...terms, maxPayoutCents: null })).toBe(750_000);
  });

  it("rejects negative or non-numeric views", () => {
    expect(() => payoutForViews(-1, terms)).toThrow(RangeError);
    expect(() => payoutForViews(Number.NaN, terms)).toThrow(RangeError);
  });
});

describe("clipEarnings", () => {
  it("counts approved clips as earned", () => {
    expect(clipEarnings({ views: 20_000, status: "approved" }, terms)).toEqual({ earnedCents: 3_000, pendingCents: 0 });
  });

  it("counts pending clips as pending", () => {
    expect(clipEarnings({ views: 20_000, status: "pending" }, terms)).toEqual({ earnedCents: 0, pendingCents: 3_000 });
  });

  it("gives rejected clips nothing", () => {
    expect(clipEarnings({ views: 20_000, status: "rejected" }, terms)).toEqual({ earnedCents: 0, pendingCents: 0 });
  });
});

describe("helpers", () => {
  it("reports views still needed to qualify", () => {
    expect(viewsUntilQualified(4_000, 10_000)).toBe(6_000);
    expect(viewsUntilQualified(12_000, 10_000)).toBe(0);
  });

  it("knows when a clip is capped", () => {
    expect(isCapped(199_999, terms)).toBe(false);
    expect(isCapped(200_000, terms)).toBe(true);
    expect(isCapped(9_999_999, { ...terms, maxPayoutCents: null })).toBe(false);
  });

  it("sums clips across campaigns with different terms", () => {
    const other = { rateCentsPer1k: 100, minViews: 0, maxPayoutCents: null };
    expect(
      sumEarnings([
        { clip: { views: 20_000, status: "approved" }, terms },
        { clip: { views: 50_000, status: "pending" }, terms: other },
        { clip: { views: 99_000, status: "rejected" }, terms: other },
      ]),
    ).toEqual({ earnedCents: 3_000, pendingCents: 5_000 });
  });
});

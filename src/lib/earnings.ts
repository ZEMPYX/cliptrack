import type { ClipStatus } from "@/db/schema";

/** The campaign terms that decide what a clip pays. */
export interface PayoutTerms {
  rateCentsPer1k: number;
  minViews: number;
  maxPayoutCents: number | null;
}

/**
 * What a clip pays at a given view count, ignoring approval status.
 * Clips under the minimum earn nothing; earnings are capped per clip.
 * Rounds down to whole cents, the same way a payout would.
 */
export function payoutForViews(views: number, terms: PayoutTerms): number {
  if (!Number.isFinite(views) || views < 0) {
    throw new RangeError(`views must be a non-negative number, got ${views}`);
  }
  if (views < terms.minViews) return 0;
  const raw = Math.floor((views * terms.rateCentsPer1k) / 1000);
  return terms.maxPayoutCents == null ? raw : Math.min(raw, terms.maxPayoutCents);
}

export interface ClipEarnings {
  /** Money from approved clips. */
  earnedCents: number;
  /** Money that pending clips would earn if approved at their current views. */
  pendingCents: number;
}

/** Splits a clip's payout into earned vs. pending based on its review status. */
export function clipEarnings(
  clip: { views: number; status: ClipStatus },
  terms: PayoutTerms,
): ClipEarnings {
  const amount = payoutForViews(clip.views, terms);
  switch (clip.status) {
    case "approved":
      return { earnedCents: amount, pendingCents: 0 };
    case "pending":
      return { earnedCents: 0, pendingCents: amount };
    case "rejected":
      return { earnedCents: 0, pendingCents: 0 };
  }
}

/** How many more views a clip needs before it starts paying, or 0 if it already qualifies. */
export function viewsUntilQualified(views: number, minViews: number): number {
  return Math.max(0, minViews - views);
}

/** True once a clip has hit its per-clip payout cap, so more views earn nothing. */
export function isCapped(views: number, terms: PayoutTerms): boolean {
  if (terms.maxPayoutCents == null) return false;
  return payoutForViews(views, terms) >= terms.maxPayoutCents;
}

/** Totals across many clips, each with its own campaign terms. */
export function sumEarnings(
  items: Array<{ clip: { views: number; status: ClipStatus }; terms: PayoutTerms }>,
): ClipEarnings {
  return items.reduce<ClipEarnings>(
    (acc, { clip, terms }) => {
      const e = clipEarnings(clip, terms);
      return {
        earnedCents: acc.earnedCents + e.earnedCents,
        pendingCents: acc.pendingCents + e.pendingCents,
      };
    },
    { earnedCents: 0, pendingCents: 0 },
  );
}

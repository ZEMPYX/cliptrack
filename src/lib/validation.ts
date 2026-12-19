import { z } from "zod";
import { CAMPAIGN_STATUSES, CLIP_STATUSES } from "@/db/schema";
import { dollarsToCents } from "./format";
import { detectPlatform, normalizePostUrl } from "./platforms";

const MAX_VIEWS = 10_000_000_000;

const cents = z.number().int().min(0).max(100_000_000);
/** A view count; accepts "12,345" as typed by a person. */
const viewsCount = z.preprocess(
  (v) => (typeof v === "string" ? v.replace(/[,\s]/g, "") : v),
  z.coerce.number({ error: "Views must be a number" }).int("Views must be a whole number").min(0).max(MAX_VIEWS),
);

/** A money field typed by a person, e.g. "$1.25". Empty means "not set". */
const dollarField = (label: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const c = dollarsToCents(v);
      if (c == null) {
        ctx.addIssue({ code: "custom", message: `${label} must be a dollar amount like 1.50` });
        return z.NEVER;
      }
      return c;
    });

/** Campaign terms in cents: the shape the database and the JSON API use. */
export const campaignInput = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  creator: z.string().trim().min(1, "Creator or brand is required").max(120),
  rateCentsPer1k: cents.refine((c) => c > 0, "Rate must be more than $0"),
  minViews: z.number({ error: "Minimum views must be a number" }).int().min(0).max(MAX_VIEWS).default(0),
  maxPayoutCents: cents.nullable().default(null),
  budgetCents: cents.nullable().default(null),
});
export type CampaignInput = z.infer<typeof campaignInput>;

/** The same campaign, as typed into the web form in dollars. */
export const campaignForm = z
  .object({
    name: z.string(),
    creator: z.string(),
    rate: dollarField("Rate"),
    minViews: z
      .string()
      .trim()
      .transform((v) => (v === "" ? 0 : Number(v.replace(/,/g, "")))),
    maxPayout: dollarField("Max payout"),
    budget: dollarField("Budget"),
  })
  .transform(({ rate, maxPayout, budget, ...rest }): z.input<typeof campaignInput> => ({
    ...rest,
    rateCentsPer1k: rate ?? 0,
    maxPayoutCents: maxPayout,
    budgetCents: budget,
  }))
  .pipe(campaignInput);

export const campaignStatusInput = z.enum(CAMPAIGN_STATUSES);

export const clipInput = z
  .object({
    campaignId: z.coerce.number().int().positive("Pick a campaign"),
    title: z.string().trim().min(1, "Give the clip a title").max(200),
    url: z.string().trim().min(1, "Paste the post link"),
    postedAt: z.coerce.date({ error: "Posted date is not a valid date" }),
    views: viewsCount.default(0),
  })
  .transform((data, ctx) => {
    const platform = detectPlatform(data.url);
    const url = normalizePostUrl(data.url);
    if (!platform || !url) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Link must be a TikTok, YouTube, Instagram or X post",
      });
      return z.NEVER;
    }
    return { ...data, url, platform };
  });
export type ClipInput = z.infer<typeof clipInput>;

export const clipStatusInput = z.enum(CLIP_STATUSES);

export const viewsInput = z.object({ views: viewsCount });

/** Flattens Zod issues into { field: message } for showing next to form inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    out[key] ??= issue.message;
  }
  return out;
}

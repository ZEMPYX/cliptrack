import { relations, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const PLATFORMS = ["tiktok", "youtube", "instagram", "x"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const CLIP_STATUSES = ["pending", "approved", "rejected"] as const;
export type ClipStatus = (typeof CLIP_STATUSES)[number];

export const CAMPAIGN_STATUSES = ["active", "ended"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

/**
 * A clipping campaign: a brand or creator pays a fixed rate per 1,000 verified views.
 * Money is stored in integer cents so totals never pick up floating-point drift.
 */
export const campaigns = sqliteTable("campaigns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  creator: text("creator").notNull(),
  rateCentsPer1k: integer("rate_cents_per_1k").notNull(),
  minViews: integer("min_views").notNull().default(0),
  maxPayoutCents: integer("max_payout_cents"),
  budgetCents: integer("budget_cents"),
  status: text("status", { enum: CAMPAIGN_STATUSES }).notNull().default("active"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

/** One posted clip submitted to a campaign. `views` is the latest known count. */
export const clips = sqliteTable(
  "clips",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    campaignId: integer("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    url: text("url").notNull().unique(),
    platform: text("platform", { enum: PLATFORMS }).notNull(),
    status: text("status", { enum: CLIP_STATUSES }).notNull().default("pending"),
    views: integer("views").notNull().default(0),
    postedAt: integer("posted_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("clips_campaign_idx").on(t.campaignId)],
);

/** Every time views are recorded we keep a snapshot, so growth can be charted. */
export const viewSnapshots = sqliteTable(
  "view_snapshots",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    clipId: integer("clip_id")
      .notNull()
      .references(() => clips.id, { onDelete: "cascade" }),
    views: integer("views").notNull(),
    recordedAt: integer("recorded_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("snapshots_clip_idx").on(t.clipId, t.recordedAt)],
);

export const campaignsRelations = relations(campaigns, ({ many }) => ({
  clips: many(clips),
}));

export const clipsRelations = relations(clips, ({ one, many }) => ({
  campaign: one(campaigns, { fields: [clips.campaignId], references: [campaigns.id] }),
  snapshots: many(viewSnapshots),
}));

export const viewSnapshotsRelations = relations(viewSnapshots, ({ one }) => ({
  clip: one(clips, { fields: [viewSnapshots.clipId], references: [clips.id] }),
}));

export type Campaign = typeof campaigns.$inferSelect;
export type Clip = typeof clips.$inferSelect;
export type ViewSnapshot = typeof viewSnapshots.$inferSelect;

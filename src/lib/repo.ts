import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import type { Database } from "@/db/client";
import {
  campaigns,
  clips,
  viewSnapshots,
  type Campaign,
  type CampaignStatus,
  type Clip,
  type ClipStatus,
  type Platform,
} from "@/db/schema";
import { clipEarnings, sumEarnings, type ClipEarnings } from "./earnings";
import { totalViewsByDay } from "./timeline";
import type { CampaignInput, ClipInput } from "./validation";

/** Thrown for problems the user can fix, e.g. a duplicate link. Safe to show in the UI. */
export class UserError extends Error {}
/** A UserError for a record that doesn't exist. */
export class NotFoundError extends UserError {}

export type ClipWithEarnings = Clip & ClipEarnings & { campaign: Campaign };
export type CampaignWithStats = Campaign & ClipEarnings & { clipCount: number; totalViews: number };

function withEarnings(clip: Clip, campaign: Campaign): ClipWithEarnings {
  return { ...clip, ...clipEarnings(clip, campaign), campaign };
}

// ---------- Campaigns ----------

export async function createCampaign(db: Database, input: CampaignInput): Promise<Campaign> {
  const [row] = await db.insert(campaigns).values(input).returning();
  return row;
}

export async function setCampaignStatus(db: Database, id: number, status: CampaignStatus) {
  const [row] = await db.update(campaigns).set({ status }).where(eq(campaigns.id, id)).returning();
  if (!row) throw new NotFoundError("Campaign not found");
  return row;
}

export async function deleteCampaign(db: Database, id: number) {
  await db.delete(campaigns).where(eq(campaigns.id, id));
}

export async function listCampaigns(db: Database): Promise<CampaignWithStats[]> {
  const rows = await db.query.campaigns.findMany({
    with: { clips: true },
    orderBy: [asc(campaigns.status), desc(campaigns.createdAt)],
  });
  return rows.map(({ clips: campaignClips, ...campaign }) => ({
    ...campaign,
    ...sumEarnings(campaignClips.map((clip) => ({ clip, terms: campaign }))),
    clipCount: campaignClips.length,
    totalViews: campaignClips.reduce((n, c) => n + c.views, 0),
  }));
}

export async function getCampaign(db: Database, id: number) {
  const row = await db.query.campaigns.findFirst({
    where: eq(campaigns.id, id),
    with: { clips: { orderBy: [desc(clips.views)] } },
  });
  if (!row) return null;
  const { clips: campaignClips, ...campaign } = row;
  const list = campaignClips.map((c) => withEarnings(c, campaign));
  return {
    campaign,
    clips: list,
    totals: sumEarnings(campaignClips.map((clip) => ({ clip, terms: campaign }))),
    totalViews: campaignClips.reduce((n, c) => n + c.views, 0),
  };
}

// ---------- Clips ----------

export async function createClip(db: Database, input: ClipInput, now = new Date()): Promise<Clip> {
  const campaign = await db.query.campaigns.findFirst({ where: eq(campaigns.id, input.campaignId) });
  if (!campaign) throw new NotFoundError("That campaign doesn't exist");
  if (campaign.status === "ended") throw new UserError("That campaign has ended");

  const existing = await db.query.clips.findFirst({ where: eq(clips.url, input.url) });
  if (existing) throw new UserError("You've already logged this post");

  return db.transaction(async (tx) => {
    const [clip] = await tx
      .insert(clips)
      .values({
        campaignId: input.campaignId,
        title: input.title,
        url: input.url,
        platform: input.platform,
        postedAt: input.postedAt,
        views: input.views,
      })
      .returning();
    await tx.insert(viewSnapshots).values({ clipId: clip.id, views: input.views, recordedAt: now });
    return clip;
  });
}

/** Records a new view count. Counts can drop when a platform removes bot views, so that's allowed. */
export async function recordViews(db: Database, clipId: number, views: number, now = new Date()) {
  return db.transaction(async (tx) => {
    const [clip] = await tx.update(clips).set({ views }).where(eq(clips.id, clipId)).returning();
    if (!clip) throw new NotFoundError("Clip not found");
    await tx.insert(viewSnapshots).values({ clipId, views, recordedAt: now });
    return clip;
  });
}

export async function setClipStatus(db: Database, clipId: number, status: ClipStatus) {
  const [clip] = await db.update(clips).set({ status }).where(eq(clips.id, clipId)).returning();
  if (!clip) throw new NotFoundError("Clip not found");
  return clip;
}

export async function deleteClip(db: Database, clipId: number) {
  await db.delete(clips).where(eq(clips.id, clipId));
}

export interface ClipFilters {
  campaignId?: number;
  platform?: Platform;
  status?: ClipStatus;
}

export async function listClips(db: Database, filters: ClipFilters = {}): Promise<ClipWithEarnings[]> {
  const conditions: SQL[] = [];
  if (filters.campaignId) conditions.push(eq(clips.campaignId, filters.campaignId));
  if (filters.platform) conditions.push(eq(clips.platform, filters.platform));
  if (filters.status) conditions.push(eq(clips.status, filters.status));

  const rows = await db.query.clips.findMany({
    where: conditions.length ? and(...conditions) : undefined,
    with: { campaign: true },
    orderBy: [desc(clips.postedAt)],
  });
  return rows.map(({ campaign, ...clip }) => withEarnings(clip, campaign));
}

export async function getClip(db: Database, clipId: number) {
  const row = await db.query.clips.findFirst({
    where: eq(clips.id, clipId),
    with: { campaign: true, snapshots: { orderBy: [asc(viewSnapshots.recordedAt)] } },
  });
  if (!row) return null;
  const { campaign, snapshots, ...clip } = row;
  return { clip: withEarnings(clip, campaign), snapshots };
}

// ---------- Dashboard ----------

export async function getDashboard(db: Database, days = 30, now = new Date()) {
  const allClips = await listClips(db);
  const snapshots = await db.select().from(viewSnapshots);

  const byPlatform = new Map<Platform, { views: number; clips: number }>();
  for (const c of allClips) {
    const p = byPlatform.get(c.platform) ?? { views: 0, clips: 0 };
    byPlatform.set(c.platform, { views: p.views + c.views, clips: p.clips + 1 });
  }

  const totals = allClips.reduce(
    (acc, c) => ({
      earnedCents: acc.earnedCents + c.earnedCents,
      pendingCents: acc.pendingCents + c.pendingCents,
      views: acc.views + c.views,
    }),
    { earnedCents: 0, pendingCents: 0, views: 0 },
  );

  return {
    totals: { ...totals, clips: allClips.length },
    timeline: totalViewsByDay(snapshots, days, now),
    topClips: [...allClips].sort((a, b) => b.views - a.views).slice(0, 5),
    platforms: [...byPlatform.entries()]
      .map(([platform, v]) => ({ platform, ...v }))
      .sort((a, b) => b.views - a.views),
  };
}

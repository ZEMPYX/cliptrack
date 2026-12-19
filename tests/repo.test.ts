import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, rmSync } from "node:fs";
import type { Client } from "@libsql/client";
import { createDatabase, runMigrations, type Database } from "@/db/client";
import {
  UserError,
  createCampaign,
  createClip,
  deleteCampaign,
  getClip,
  getDashboard,
  listCampaigns,
  listClips,
  recordViews,
  setCampaignStatus,
  setClipStatus,
} from "@/lib/repo";
import { campaignInput, clipInput } from "@/lib/validation";

// A fresh on-disk database per test (libSQL transactions don't work on :memory:).
// Relative "file:" URLs work the same on Windows, macOS and Linux; absolute ones don't.
const dir = `.test-dbs/run-${process.pid}`;
mkdirSync(dir, { recursive: true });
let db: Database;
let client: Client;
let n = 0;

beforeEach(async () => {
  ({ db, client } = createDatabase(`file:${dir}/test-${n++}.db`));
  await runMigrations(db);
});

// Close each connection: Windows won't delete a database file that's still open.
afterEach(() => client.close());

afterAll(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }));

const newCampaign = (overrides = {}) =>
  createCampaign(
    db,
    campaignInput.parse({ name: "Launch", creator: "Nova", rateCentsPer1k: 100, minViews: 1_000, maxPayoutCents: 5_000, ...overrides }),
  );

const newClip = (campaignId: number, url: string, views = 0) =>
  createClip(db, clipInput.parse({ campaignId, title: "Clip", url, postedAt: "2026-12-01", views }));

describe("repo", () => {
  it("creates a clip with a first view snapshot", async () => {
    const c = await newCampaign();
    const clip = await newClip(c.id, "https://tiktok.com/@a/video/1", 2_000);
    const found = await getClip(db, clip.id);
    expect(found?.snapshots.map((s) => s.views)).toEqual([2_000]);
    expect(found?.clip.pendingCents).toBe(200);
  });

  it("refuses the same post twice, even with tracking params", async () => {
    const c = await newCampaign();
    await newClip(c.id, "https://www.tiktok.com/@a/video/1");
    await expect(newClip(c.id, "https://tiktok.com/@a/video/1?is_from_webapp=1")).rejects.toThrow(UserError);
  });

  it("refuses clips for ended campaigns", async () => {
    const c = await newCampaign();
    await setCampaignStatus(db, c.id, "ended");
    await expect(newClip(c.id, "https://x.com/a/status/1")).rejects.toThrow("ended");
  });

  it("records views and moves earnings from pending to earned on approval", async () => {
    const c = await newCampaign();
    const clip = await newClip(c.id, "https://youtube.com/shorts/abc");
    await recordViews(db, clip.id, 3_000_000, new Date("2026-12-02"));
    await setClipStatus(db, clip.id, "approved");

    const [summary] = await listCampaigns(db);
    expect(summary).toMatchObject({ clipCount: 1, totalViews: 3_000_000, earnedCents: 5_000, pendingCents: 0 });
    expect((await getClip(db, clip.id))?.snapshots).toHaveLength(2);
  });

  it("filters clips by platform and status", async () => {
    const c = await newCampaign();
    await newClip(c.id, "https://tiktok.com/@a/video/1");
    const ig = await newClip(c.id, "https://instagram.com/reel/abc");
    await setClipStatus(db, ig.id, "approved");

    expect(await listClips(db, { platform: "instagram" })).toHaveLength(1);
    expect(await listClips(db, { status: "pending" })).toHaveLength(1);
    expect(await listClips(db, { campaignId: c.id })).toHaveLength(2);
  });

  it("deletes a campaign's clips and snapshots with it", async () => {
    const c = await newCampaign();
    const clip = await newClip(c.id, "https://tiktok.com/@a/video/1");
    await deleteCampaign(db, c.id);
    expect(await getClip(db, clip.id)).toBeNull();
    expect(await listClips(db)).toHaveLength(0);
  });

  it("builds the dashboard totals", async () => {
    const a = await newCampaign();
    const b = await newCampaign({ rateCentsPer1k: 200, minViews: 0, maxPayoutCents: null });
    const c1 = await newClip(a.id, "https://tiktok.com/@a/video/1", 10_000);
    await newClip(b.id, "https://x.com/a/status/2", 5_000);
    await setClipStatus(db, c1.id, "approved");

    const d = await getDashboard(db, 7);
    expect(d.totals).toEqual({ earnedCents: 1_000, pendingCents: 1_000, views: 15_000, clips: 2 });
    expect(d.platforms[0]).toEqual({ platform: "tiktok", views: 10_000, clips: 1 });
    expect(d.timeline).toHaveLength(7);
    expect(d.timeline.at(-1)?.totalViews).toBe(15_000);
  });
});

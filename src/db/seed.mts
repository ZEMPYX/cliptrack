/**
 * Fills the database with made-up demo campaigns and clips so the dashboard
 * has something to show. All names and numbers here are fictional.
 * Run with: npm run db:seed
 */
import { pathToFileURL } from "node:url";
import { createDatabase, runMigrations } from "./client";
import { campaigns, clips, viewSnapshots } from "./schema";

const DAY = 24 * 60 * 60 * 1000;

// Small deterministic random generator, so every seed run gives the same data.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

export async function seed(url = process.env.DATABASE_URL ?? "file:cliptrack.db", now = Date.now()) {
  const { db, client } = createDatabase(url, process.env.DATABASE_AUTH_TOKEN);
  await runMigrations(db);
  const rand = rng(42);

  await db.delete(viewSnapshots);
  await db.delete(clips);
  await db.delete(campaigns);
  await client.execute("DELETE FROM sqlite_sequence"); // restart ids at 1 for tidy demo URLs

  const created = await db
    .insert(campaigns)
    .values([
      { name: "Season 3 launch", creator: "Nova Arena (game studio)", rateCentsPer1k: 150, minViews: 10_000, maxPayoutCents: 30_000, budgetCents: 2_500_000 },
      { name: "Late-night stream highlights", creator: "PixelPeak (streamer)", rateCentsPer1k: 100, minViews: 5_000, maxPayoutCents: 15_000, budgetCents: 500_000 },
      { name: "Podcast moments", creator: "The Overtime Pod", rateCentsPer1k: 80, minViews: 20_000, maxPayoutCents: null, budgetCents: 1_000_000 },
      { name: "Summer energy drink promo", creator: "Volt Fizz", rateCentsPer1k: 200, minViews: 15_000, maxPayoutCents: 50_000, budgetCents: 1_500_000, status: "ended" },
    ])
    .returning();

  const titles = [
    "Clutch 1v4 to win the final circle",
    "He did NOT expect that ending",
    "Chat went crazy after this play",
    "Funniest moment of the whole stream",
    "The comeback nobody saw coming",
    "Hot take on ranked that started a debate",
    "Speedrun world record attempt",
    "Reacting to the new map for the first time",
    "Best trickshot of the week",
    "When the duo finally clicks",
    "Guest tells the wildest story",
    "Unboxing the new collab drop",
  ];
  const platforms = ["tiktok", "youtube", "instagram", "x"] as const;
  const weights = [0.45, 0.25, 0.2, 0.1];
  const pickPlatform = () => {
    let r = rand();
    for (let i = 0; i < platforms.length; i++) if ((r -= weights[i]) <= 0) return platforms[i];
    return "tiktok";
  };
  const statuses = ["approved", "approved", "approved", "pending", "rejected"] as const;
  const hosts = { tiktok: "tiktok.com/@democlips/video/", youtube: "youtube.com/shorts/", instagram: "instagram.com/reel/", x: "x.com/democlips/status/" };

  let n = 0;
  for (const campaign of created) {
    const count = campaign.status === "ended" ? 3 : 4 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) {
      const platform = pickPlatform();
      const postedDaysAgo = 2 + Math.floor(rand() * 26);
      const postedAt = now - postedDaysAgo * DAY;
      const finalViews = Math.floor(2_000 + rand() ** 2 * 400_000);
      const [clip] = await db
        .insert(clips)
        .values({
          campaignId: campaign.id,
          title: titles[n % titles.length],
          url: `https://${hosts[platform]}${7_300_000_000 + n * 7919}`,
          platform,
          status: statuses[Math.floor(rand() * statuses.length)],
          views: finalViews,
          postedAt: new Date(postedAt),
        })
        .returning();
      n++;

      // Views grow fast for the first few days, then level off.
      const checks = Math.min(postedDaysAgo, 8);
      const snaps = [];
      for (let k = 1; k <= checks; k++) {
        const progress = 1 - Math.exp((-3 * k) / checks);
        const day = postedAt + Math.round((k * postedDaysAgo) / checks) * DAY - 2 * 60 * 60 * 1000;
        snaps.push({ clipId: clip.id, views: Math.round((finalViews * progress) / (1 - Math.exp(-3))), recordedAt: new Date(Math.min(day, now)) });
      }
      snaps[snaps.length - 1].views = finalViews;
      await db.insert(viewSnapshots).values(snaps);
    }
  }

  client.close();
  return { campaigns: created.length, clips: n };
}

// Run only when called as a script. pathToFileURL makes this work on Windows paths too.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await seed();
  console.log(`Seeded ${result.campaigns} campaigns and ${result.clips} clips.`);
}

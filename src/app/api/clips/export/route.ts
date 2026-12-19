import { connection, type NextRequest } from "next/server";
import { db } from "@/db";
import { CLIP_STATUSES, PLATFORMS, type ClipStatus, type Platform } from "@/db/schema";
import { toCsv } from "@/lib/csv";
import { PLATFORM_LABELS } from "@/lib/platforms";
import { listClips } from "@/lib/repo";
import { handle } from "../../_lib";

const pick = <T extends string>(v: string | null, allowed: readonly T[]) =>
  v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;

/** GET /api/clips/export: the clip list as a CSV file, for payout tracking in a spreadsheet. */
export const GET = handle(async (req: NextRequest) => {
  await connection();
  const params = req.nextUrl.searchParams;
  const clips = await listClips(db, {
    platform: pick<Platform>(params.get("platform"), PLATFORMS),
    status: pick<ClipStatus>(params.get("status"), CLIP_STATUSES),
  });

  const csv = toCsv(
    ["Posted", "Title", "Campaign", "Platform", "Status", "Views", "Earned (USD)", "Pending (USD)", "Link"],
    clips.map((c) => [
      c.postedAt.toISOString().slice(0, 10),
      c.title,
      c.campaign.name,
      PLATFORM_LABELS[c.platform],
      c.status,
      c.views,
      (c.earnedCents / 100).toFixed(2),
      (c.pendingCents / 100).toFixed(2),
      c.url,
    ]),
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cliptrack-clips-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
});

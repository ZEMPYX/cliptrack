import { NextResponse, connection, type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { CLIP_STATUSES, PLATFORMS } from "@/db/schema";
import { createClip, listClips } from "@/lib/repo";
import { clipInput } from "@/lib/validation";
import { handle } from "../_lib";

const filters = z.object({
  campaignId: z.coerce.number().int().positive().optional(),
  platform: z.enum(PLATFORMS).optional(),
  status: z.enum(CLIP_STATUSES).optional(),
});

/** GET /api/clips?campaignId=&platform=&status= */
export const GET = handle(async (req: NextRequest) => {
  await connection();
  const query = filters.parse(Object.fromEntries(req.nextUrl.searchParams));
  const clips = await listClips(db, query);
  // The nested campaign is available at /api/campaigns; keep this payload flat.
  return NextResponse.json({ clips: clips.map(({ campaign, ...clip }) => ({ ...clip, campaignName: campaign.name })) });
});

/** POST /api/clips: log a clip. The platform is detected from the link. */
export const POST = handle(async (req: Request) => {
  const input = clipInput.parse(await req.json());
  const clip = await createClip(db, input);
  return NextResponse.json({ clip }, { status: 201 });
});

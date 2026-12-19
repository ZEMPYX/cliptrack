import { NextResponse, connection } from "next/server";
import { db } from "@/db";
import { createCampaign, listCampaigns } from "@/lib/repo";
import { campaignInput } from "@/lib/validation";
import { handle } from "../_lib";

/** GET /api/campaigns: every campaign with clip counts, views and earnings. */
export const GET = handle(async () => {
  await connection();
  return NextResponse.json({ campaigns: await listCampaigns(db) });
});

/** POST /api/campaigns: create a campaign. Money fields are integer cents. */
export const POST = handle(async (req: Request) => {
  const input = campaignInput.parse(await req.json());
  const campaign = await createCampaign(db, input);
  return NextResponse.json({ campaign }, { status: 201 });
});

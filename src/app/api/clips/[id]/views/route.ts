import { NextResponse } from "next/server";
import { db } from "@/db";
import { recordViews } from "@/lib/repo";
import { viewsInput } from "@/lib/validation";
import { handle, notFound, parseId } from "../../../_lib";

/**
 * POST /api/clips/:id/views  { "views": 125000 }
 * Records a new view count, e.g. from a script that checks your posts every few hours.
 */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/clips/[id]/views">) => {
  const id = parseId((await ctx.params).id);
  if (!id) return notFound("Clip");
  const { views } = viewsInput.parse(await req.json());
  const clip = await recordViews(db, id, views);
  return NextResponse.json({ clip });
});

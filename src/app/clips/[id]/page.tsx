import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { deleteClipAction, setClipStatusAction } from "@/app/actions";
import { db } from "@/db";
import { CLIP_STATUSES } from "@/db/schema";
import { ViewsForm } from "@/components/forms";
import { PageHeader, StatTile, StatusBadge } from "@/components/ui";
import { ViewsChart } from "@/components/views-chart";
import { isCapped, viewsUntilQualified } from "@/lib/earnings";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { PLATFORM_LABELS } from "@/lib/platforms";
import { getClip } from "@/lib/repo";

export const metadata: Metadata = { title: "Clip" };

export default async function ClipPage(props: PageProps<"/clips/[id]">) {
  await connection();
  const { id } = await props.params;
  const data = await getClip(db, Number(id));
  if (!data) notFound();
  const { clip, snapshots } = data;
  const { campaign } = clip;

  const needed = viewsUntilQualified(clip.views, campaign.minViews);
  const capped = isCapped(clip.views, campaign);
  const amount = clip.earnedCents || clip.pendingCents;

  return (
    <>
      <PageHeader
        title={clip.title}
        subtitle={
          <>
            <Link href={`/campaigns/${campaign.id}`} className="hover:underline">
              {campaign.name}
            </Link>
            {` · ${PLATFORM_LABELS[clip.platform]} · posted ${formatDate(clip.postedAt)} · `}
            <a href={clip.url} target="_blank" rel="noopener noreferrer" className="underline">
              Open post ↗
            </a>
          </>
        }
      >
        <StatusBadge status={clip.status} />
      </PageHeader>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Views" value={formatNumber(clip.views)} />
        <StatTile
          label={clip.status === "approved" ? "Earned" : clip.status === "pending" ? "Pending" : "Earnings"}
          value={clip.status === "rejected" ? "$0.00" : formatCents(amount)}
          note={
            needed > 0
              ? `${formatNumber(needed)} more views to qualify`
              : capped
                ? "Hit the per-clip cap"
                : `${formatCents(campaign.rateCentsPer1k)} per 1,000 views`
          }
        />
        <StatTile label="View checks" value={String(snapshots.length)} note="Times views were recorded" />
      </section>

      <section className="card mt-6 p-5">
        <h2 className="mb-3 font-semibold">Views over time</h2>
        <ViewsChart
          label={`Views over time for ${clip.title}`}
          points={snapshots.map((s) => ({ date: s.recordedAt.toISOString(), value: s.views }))}
        />
        <div className="mt-5 border-t border-line pt-5">
          <ViewsForm clipId={clip.id} current={clip.views} />
        </div>
      </section>

      <section className="mt-6 flex flex-wrap items-center gap-3">
        <span className="text-sm text-ink-2">Review status:</span>
        {CLIP_STATUSES.filter((s) => s !== clip.status).map((s) => (
          <form key={s} action={setClipStatusAction.bind(null, clip.id)}>
            <input type="hidden" name="status" value={s} />
            <button className="btn btn-quiet">Mark {s}</button>
          </form>
        ))}
        <form action={deleteClipAction.bind(null, clip.id, campaign.id)} className="ml-auto">
          <button className="btn btn-quiet" style={{ color: "var(--bad)" }}>
            Delete clip
          </button>
        </form>
      </section>
    </>
  );
}

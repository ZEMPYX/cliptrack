import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { setCampaignStatusAction } from "@/app/actions";
import { db } from "@/db";
import { ClipTable } from "@/components/clip-table";
import { ClipForm } from "@/components/forms";
import { EmptyState, PageHeader, StatTile } from "@/components/ui";
import { formatCents, formatCompact, formatNumber } from "@/lib/format";
import { getCampaign } from "@/lib/repo";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage(props: PageProps<"/campaigns/[id]">) {
  await connection();
  const { id } = await props.params;
  const data = await getCampaign(db, Number(id));
  if (!data) notFound();
  const { campaign, clips, totals, totalViews } = data;
  const ended = campaign.status === "ended";

  const terms = [
    `${formatCents(campaign.rateCentsPer1k)} per 1,000 views`,
    `${formatNumber(campaign.minViews)} views to qualify`,
    campaign.maxPayoutCents != null ? `${formatCents(campaign.maxPayoutCents)} max per clip` : "No cap per clip",
  ];

  return (
    <>
      <PageHeader title={campaign.name} subtitle={`${campaign.creator} · ${terms.join(" · ")}`}>
        <form action={setCampaignStatusAction.bind(null, campaign.id)}>
          <input type="hidden" name="status" value={ended ? "active" : "ended"} />
          <button className="btn btn-quiet">{ended ? "Reopen campaign" : "Mark as ended"}</button>
        </form>
      </PageHeader>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Earned" value={formatCents(totals.earnedCents)} />
        <StatTile label="Pending" value={formatCents(totals.pendingCents)} />
        <StatTile label="Views" value={formatCompact(totalViews)} />
        <StatTile
          label="Campaign budget"
          value={campaign.budgetCents != null ? formatCents(campaign.budgetCents) : "Not set"}
          note="Shared by every clipper on the campaign"
        />
      </section>

      <section className="mt-6">
        <h2 className="mb-3 font-semibold">Clips</h2>
        {clips.length ? (
          <ClipTable clips={clips} showCampaign={false} />
        ) : (
          <EmptyState title="No clips logged for this campaign yet" />
        )}
      </section>

      <section className="mt-6">
        {ended ? (
          <p className="text-sm text-ink-2">This campaign has ended, so new clips can&apos;t be added.</p>
        ) : (
          <ClipForm campaignId={campaign.id} />
        )}
      </section>
    </>
  );
}

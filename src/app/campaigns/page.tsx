import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/db";
import { CampaignForm } from "@/components/forms";
import { EmptyState, PageHeader } from "@/components/ui";
import { formatCents, formatCompact, formatNumber } from "@/lib/format";
import { listCampaigns } from "@/lib/repo";

export const metadata: Metadata = { title: "Campaigns" };

export default async function CampaignsPage() {
  await connection();
  const campaigns = await listCampaigns(db);

  return (
    <>
      <PageHeader title="Campaigns" subtitle="The campaigns you're clipping for and what each one pays" />

      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns yet">Add the first one below.</EmptyState>
      ) : (
        <div className="card overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th className="num">Rate / 1K</th>
                <th className="num">Min views</th>
                <th className="num">Clips</th>
                <th className="num">Views</th>
                <th className="num">Earned</th>
                <th className="num">Pending</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/campaigns/${c.id}`} className="font-medium hover:underline">
                      {c.name}
                    </Link>
                    <div className="text-xs text-ink-2">
                      {c.creator}
                      {c.status === "ended" && " · Ended"}
                    </div>
                  </td>
                  <td className="num">{formatCents(c.rateCentsPer1k)}</td>
                  <td className="num">{formatNumber(c.minViews)}</td>
                  <td className="num">{c.clipCount}</td>
                  <td className="num">{formatCompact(c.totalViews)}</td>
                  <td className="num">{formatCents(c.earnedCents)}</td>
                  <td className="num text-ink-2">{formatCents(c.pendingCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8">
        <CampaignForm />
      </div>
    </>
  );
}

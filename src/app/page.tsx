import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/db";
import { ClipTable } from "@/components/clip-table";
import { PlatformBars } from "@/components/platform-bars";
import { EmptyState, PageHeader, StatTile } from "@/components/ui";
import { ViewsChart } from "@/components/views-chart";
import { formatCents, formatCompact } from "@/lib/format";
import { getDashboard } from "@/lib/repo";

export default async function DashboardPage() {
  await connection();
  const d = await getDashboard(db, 30);

  if (d.totals.clips === 0) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <EmptyState title="No clips yet">
          <Link href="/campaigns" className="underline">Add a campaign</Link>, then log the clips you post for it.
          Or run <code>npm run db:seed</code> for demo data.
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Your clipping across every campaign" />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Earned" value={formatCents(d.totals.earnedCents)} note="From approved clips" />
        <StatTile label="Pending" value={formatCents(d.totals.pendingCents)} note="If pending clips are approved" />
        <StatTile label="Total views" value={formatCompact(d.totals.views)} />
        <StatTile label="Clips posted" value={String(d.totals.clips)} />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="font-semibold">Total views, last 30 days</h2>
          <p className="mb-3 text-sm text-ink-2">All clips added together, by day</p>
          <ViewsChart
            label="Total views across all clips over the last 30 days"
            points={d.timeline.map((p) => ({ date: p.day.toISOString(), value: p.totalViews }))}
          />
        </div>
        <div className="card p-5">
          <h2 className="mb-4 font-semibold">Views by platform</h2>
          <PlatformBars rows={d.platforms} />
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-semibold">Top clips</h2>
          <Link href="/clips" className="text-sm text-ink-2 hover:underline">
            All clips →
          </Link>
        </div>
        <ClipTable clips={d.topClips} />
      </section>
    </>
  );
}

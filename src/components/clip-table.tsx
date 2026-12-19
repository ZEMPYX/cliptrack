import Link from "next/link";
import type { ClipWithEarnings } from "@/lib/repo";
import { formatCents, formatDate, formatNumber } from "@/lib/format";
import { PlatformTag, StatusBadge } from "./ui";

export function ClipTable({ clips, showCampaign = true }: { clips: ClipWithEarnings[]; showCampaign?: boolean }) {
  return (
    <div className="card overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Clip</th>
            {showCampaign && <th>Campaign</th>}
            <th>Platform</th>
            <th>Status</th>
            <th className="num">Views</th>
            <th className="num">Earnings</th>
            <th>Posted</th>
          </tr>
        </thead>
        <tbody>
          {clips.map((c) => {
            const amount = c.earnedCents || c.pendingCents;
            return (
              <tr key={c.id}>
                <td className="max-w-72 truncate">
                  <Link href={`/clips/${c.id}`} className="font-medium hover:underline">
                    {c.title}
                  </Link>
                </td>
                {showCampaign && (
                  <td className="whitespace-nowrap">
                    <Link href={`/campaigns/${c.campaignId}`} className="text-ink-2 hover:underline">
                      {c.campaign.name}
                    </Link>
                  </td>
                )}
                <td>
                  <PlatformTag platform={c.platform} />
                </td>
                <td>
                  <StatusBadge status={c.status} />
                </td>
                <td className="num">{formatNumber(c.views)}</td>
                <td className="num whitespace-nowrap">
                  {c.status === "rejected" ? (
                    <span className="text-ink-2">–</span>
                  ) : (
                    <span className={c.status === "pending" ? "text-ink-2" : undefined}>
                      {formatCents(amount)}
                      {c.status === "pending" && amount > 0 && <span className="sr-only"> pending</span>}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap text-ink-2">{formatDate(c.postedAt)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

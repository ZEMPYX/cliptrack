export interface Snapshot {
  clipId: number;
  views: number;
  recordedAt: Date;
}

export interface TimelinePoint {
  /** Start of the day, in UTC. */
  day: Date;
  /** Total views across all clips as of the end of that day. */
  totalViews: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Turns per-clip view snapshots into one total-views-per-day series.
 * For each day, every clip counts at its latest known view count up to the
 * end of that day, so a clip that wasn't re-checked still counts.
 */
export function totalViewsByDay(snapshots: Snapshot[], days: number, now = new Date()): TimelinePoint[] {
  if (days < 1) return [];
  const sorted = [...snapshots].sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());
  const today = startOfUtcDay(now);
  const firstDay = today - (days - 1) * DAY_MS;

  const latest = new Map<number, number>();
  let total = 0;
  let i = 0;
  const points: TimelinePoint[] = [];

  for (let day = firstDay; day <= today; day += DAY_MS) {
    const endOfDay = day + DAY_MS;
    while (i < sorted.length && sorted[i].recordedAt.getTime() < endOfDay) {
      const s = sorted[i];
      total += s.views - (latest.get(s.clipId) ?? 0);
      latest.set(s.clipId, s.views);
      i++;
    }
    points.push({ day: new Date(day), totalViews: total });
  }
  return points;
}

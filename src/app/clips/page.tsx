import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/db";
import { CLIP_STATUSES, PLATFORMS, type ClipStatus, type Platform } from "@/db/schema";
import { ClipTable } from "@/components/clip-table";
import { EmptyState, PageHeader } from "@/components/ui";
import { PLATFORM_LABELS } from "@/lib/platforms";
import { listClips } from "@/lib/repo";

export const metadata: Metadata = { title: "Clips" };

const pick = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;

export default async function ClipsPage(props: PageProps<"/clips">) {
  await connection();
  const params = await props.searchParams;
  const platform = pick<Platform>(params.platform, PLATFORMS);
  const status = pick<ClipStatus>(params.status, CLIP_STATUSES);
  const clips = await listClips(db, { platform, status });

  const query = new URLSearchParams();
  if (platform) query.set("platform", platform);
  if (status) query.set("status", status);

  return (
    <>
      <PageHeader title="Clips" subtitle="Every clip you've logged">
        <a className="btn btn-quiet" href={`/api/clips/export?${query}`} download>
          Export CSV
        </a>
      </PageHeader>

      {/* Plain GET form: filters live in the URL, so they can be bookmarked and shared. */}
      <form className="mb-4 flex flex-wrap items-end gap-3" action="/clips">
        <label className="text-sm">
          <span className="mb-1 block font-medium">Platform</span>
          <select name="platform" defaultValue={platform ?? ""} className="field w-44">
            <option value="">All platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {PLATFORM_LABELS[p]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-medium">Status</span>
          <select name="status" defaultValue={status ?? ""} className="field w-36">
            <option value="">Any status</option>
            {CLIP_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-quiet">Filter</button>
        {(platform || status) && (
          <Link href="/clips" className="pb-2 text-sm text-ink-2 hover:underline">
            Clear
          </Link>
        )}
      </form>

      {clips.length ? <ClipTable clips={clips} /> : <EmptyState title="No clips match these filters" />}
    </>
  );
}

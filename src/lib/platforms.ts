import type { Platform } from "@/db/schema";

export const PLATFORM_LABELS: Record<Platform, string> = {
  tiktok: "TikTok",
  youtube: "YouTube Shorts",
  instagram: "Instagram Reels",
  x: "X",
};

const HOSTS: Array<{ platform: Platform; hosts: string[] }> = [
  { platform: "tiktok", hosts: ["tiktok.com", "vm.tiktok.com", "vt.tiktok.com"] },
  { platform: "youtube", hosts: ["youtube.com", "youtu.be"] },
  { platform: "instagram", hosts: ["instagram.com"] },
  { platform: "x", hosts: ["x.com", "twitter.com"] },
];

/** Parses a link and returns its URL object, adding https:// if it was left off. */
function parse(input: string): URL | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
}

function hostMatches(hostname: string, host: string): boolean {
  return hostname === host || hostname.endsWith(`.${host}`);
}

/** Works out which platform a post link belongs to, or null if it's not one we support. */
export function detectPlatform(input: string): Platform | null {
  const url = parse(input);
  if (!url) return null;
  const hostname = url.hostname.toLowerCase();
  for (const { platform, hosts } of HOSTS) {
    if (hosts.some((h) => hostMatches(hostname, h))) return platform;
  }
  return null;
}

/**
 * Normalizes a post link so the same clip can't be submitted twice with
 * different tracking parameters: lowercases the host, drops "www.", strips
 * the query string and hash, and removes a trailing slash.
 * YouTube keeps its `v` parameter, since that is the video id.
 */
export function normalizePostUrl(input: string): string | null {
  const url = parse(input);
  if (!url || !detectPlatform(input)) return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  const videoId = host.endsWith("youtube.com") ? url.searchParams.get("v") : null;
  const pathname = url.pathname.replace(/\/+$/, "");
  return `https://${host}${pathname}${videoId ? `?v=${videoId}` : ""}`;
}

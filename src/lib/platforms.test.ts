import { describe, expect, it } from "vitest";
import { detectPlatform, normalizePostUrl } from "./platforms";

describe("detectPlatform", () => {
  it.each([
    ["https://www.tiktok.com/@zempyxclips/video/7312345678901234567", "tiktok"],
    ["https://vm.tiktok.com/ZMabc123/", "tiktok"],
    ["https://youtube.com/shorts/abcDEF12345", "youtube"],
    ["https://youtu.be/abcDEF12345", "youtube"],
    ["https://www.instagram.com/reel/C1a2b3c4d5/", "instagram"],
    ["https://x.com/someone/status/1790000000000000000", "x"],
    ["https://twitter.com/someone/status/1790000000000000000", "x"],
    ["tiktok.com/@someone/video/1", "tiktok"],
  ])("%s -> %s", (url, platform) => {
    expect(detectPlatform(url)).toBe(platform);
  });

  it("returns null for other sites and junk", () => {
    expect(detectPlatform("https://example.com/video")).toBeNull();
    expect(detectPlatform("https://nottiktok.com/video")).toBeNull();
    expect(detectPlatform("not a url at all")).toBeNull();
    expect(detectPlatform("")).toBeNull();
  });
});

describe("normalizePostUrl", () => {
  it("strips tracking parameters, www and trailing slashes", () => {
    expect(normalizePostUrl("https://www.tiktok.com/@a/video/123/?is_from_webapp=1&sender_device=pc")).toBe(
      "https://tiktok.com/@a/video/123",
    );
  });

  it("treats the same post with different tracking as the same link", () => {
    const a = normalizePostUrl("https://www.instagram.com/reel/C1a2b3/?igsh=abc");
    const b = normalizePostUrl("instagram.com/reel/C1a2b3");
    expect(a).toBe(b);
  });

  it("keeps the YouTube video id", () => {
    expect(normalizePostUrl("https://m.youtube.com/watch?v=abc123&t=42s")).toBe("https://youtube.com/watch?v=abc123");
  });

  it("returns null for unsupported links", () => {
    expect(normalizePostUrl("https://example.com/a")).toBeNull();
  });
});

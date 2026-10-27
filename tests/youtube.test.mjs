import { afterEach, describe, expect, it, vi } from "vitest";
import { parseYouTubeId, ytEmbedUrl } from "../lib/youtube.js";
import { getYouTubeEmbeddability } from "../lib/youtubeApi.js";

const ID = "dQw4w9WgXcQ";

describe("parseYouTubeId", () => {
  it("accepts every common YouTube URL form", () => {
    expect(parseYouTubeId(`https://www.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://youtube.com/watch?v=${ID}&t=42s`)).toBe(ID);
    expect(parseYouTubeId(`https://m.youtube.com/watch?v=${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://youtu.be/${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://www.youtube.com/embed/${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://www.youtube.com/shorts/${ID}`)).toBe(ID);
    expect(parseYouTubeId(`https://www.youtube.com/live/${ID}`)).toBe(ID);
    expect(parseYouTubeId(`youtube.com/watch?v=${ID}`)).toBe(ID); // no scheme
    expect(parseYouTubeId(ID)).toBe(ID); // bare id
  });

  it("rejects non-YouTube hosts and lookalikes", () => {
    expect(parseYouTubeId(`https://evil.com/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://youtube.com.evil.com/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId(`https://notyoutube.com/watch?v=${ID}`)).toBeNull();
  });

  it("rejects dangerous or malformed input", () => {
    expect(parseYouTubeId("javascript:alert(1)")).toBeNull();
    expect(parseYouTubeId(`ftp://youtube.com/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeId("https://www.youtube.com/watch?v=short")).toBeNull();
    expect(parseYouTubeId(`https://www.youtube.com/watch?v=${ID}<script>`)).toBeNull();
    expect(parseYouTubeId("")).toBeNull();
    expect(parseYouTubeId(null)).toBeNull();
  });

  it("reconstructs the embed URL itself", () => {
    expect(ytEmbedUrl(ID)).toBe(`https://www.youtube.com/embed/${ID}`);
  });
});

describe("YouTube embed availability", () => {
  const originalApiKey = process.env.YOUTUBE_API_KEY;
  afterEach(() => {
    if (originalApiKey === undefined) delete process.env.YOUTUBE_API_KEY;
    else process.env.YOUTUBE_API_KEY = originalApiKey;
    vi.unstubAllGlobals();
  });

  it("reports an explicit non-embeddable status from the Data API", async () => {
    process.env.YOUTUBE_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ items: [{ status: { embeddable: false } }] }), { status: 200 })));

    await expect(getYouTubeEmbeddability("xYz12345678")).resolves.toEqual({ available: true, embeddable: false });
  });

  it("allows the caller to fall back when no API key is configured", async () => {
    delete process.env.YOUTUBE_API_KEY;
    await expect(getYouTubeEmbeddability("Abc12345678")).resolves.toEqual({ available: false, embeddable: null });
  });
});

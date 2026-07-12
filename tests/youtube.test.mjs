import { describe, expect, it } from "vitest";
import { parseYouTubeId, ytEmbedUrl } from "../lib/youtube.js";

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

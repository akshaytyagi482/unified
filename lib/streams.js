/**
 * Playback helpers shared by the player.
 *
 * pickSources() decides what the <video> loads: an adaptive HLS manifest when
 * present (real quality ladder), otherwise a progressive MP4. captionsVtt()
 * generates a real WebVTT track on the fly so the CC toggle actually renders
 * captions with zero backend — and demonstrates that captions are per-viewer.
 */

const DEFAULT_MP4 =
  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4";

export function pickSources(video = {}) {
  return {
    hlsUrl: video.hlsUrl || null,
    mp4Url: video.mp4Url || DEFAULT_MP4,
  };
}

export function captionsVtt(title = "YouToo") {
  return [
    "WEBVTT",
    "",
    "00:00:00.000 --> 00:00:06.000",
    `♪ ${title} ♪`,
    "",
    "00:00:06.000 --> 00:00:14.000",
    "These captions are yours — everyone in the party picks their own.",
    "",
    "00:00:14.000 --> 00:00:24.000",
    "Speed, quality and filters stay personal too.",
    "",
    "00:00:24.000 --> 00:01:00.000",
    "Drop a 📍 timestamp reaction anywhere on the scrubber.",
  ].join("\n");
}

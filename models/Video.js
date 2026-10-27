import mongoose from "mongoose";

/**
 * A video. `imported` marks content carried over from classic YouTube;
 * `exclusive` marks YouToo-only content used to incentivize migration.
 * Timestamp reactions live here so friends can discover pinned moments.
 */
const TimestampReactionSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: String,
    t: Number, // seconds into the video
    emoji: String,
    note: String,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const VideoSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true, index: true },
    title: { type: String, required: true },
    description: String,
    channel: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    channelName: String,
    channelHandle: String,
    thumbnail: String,
    embeddable: Boolean,
    durationSeconds: Number,
    views: { type: Number, default: 0 },
    publishedAt: { type: Date, default: Date.now },
    category: String,
    imported: { type: Boolean, default: true },
    exclusive: { type: Boolean, default: false },
    upload: { type: Boolean, default: false }, // user-uploaded (vs imported)
    live: { type: Boolean, default: false },
    // Playback sources. hlsUrl is an adaptive .m3u8 (multiple renditions ->
    // real per-viewer quality control); mp4Url is a progressive fallback.
    // In production these are produced by a transcoder (Mux / Cloudflare
    // Stream): upload -> transcode -> {hlsUrl, mp4Url, thumbnail}.
    hlsUrl: String,
    mp4Url: String,
    captionsUrl: String, // optional external WebVTT; player also generates one
    // Cloudflare Stream pipeline: browser upload -> transcode -> ready.
    stream: {
      uid: String, // Cloudflare Stream video id
      playbackId: String,
      status: { type: String, enum: ["pending", "ready", "errored"], default: "ready" },
    },
    visibility: { type: String, enum: ["public", "unlisted", "private", "vip"], default: "public" },
    requireSignedURL: { type: Boolean, default: false }, // gate exclusives / VIP content
    isShort: { type: Boolean, default: false },
    timestampReactions: [TimestampReactionSchema],
  },
  { timestamps: true }
);

VideoSchema.index({ title: "text", description: "text" });

export default mongoose.models.Video || mongoose.model("Video", VideoSchema);

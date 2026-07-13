import mongoose from "mongoose";

/**
 * Per-video like/dislike, keyed by slug so it works for every video —
 * our own records and YouTube-API results alike. Title/thumbnail are
 * denormalized at rating time so "liked by your friends" can render
 * without a lookup.
 */
const RatingSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    title: String,
    thumbnail: String,
    likedBy: { type: [String], index: true }, // handles
    dislikedBy: [String],
  },
  { timestamps: true }
);

export default mongoose.models.Rating || mongoose.model("Rating", RatingSchema);

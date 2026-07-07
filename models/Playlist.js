import mongoose from "mongoose";

const PlaylistVideoSchema = new mongoose.Schema(
  {
    youtubeId: { type: String, required: true },
    title: String,
    thumbnail: String,
  },
  { _id: false }
);

const PlaylistSchema = new mongoose.Schema(
  {
    ownerHandle: { type: String, required: true, index: true },
    title: { type: String, required: true },
    videos: [PlaylistVideoSchema],
  },
  { timestamps: true }
);

export default mongoose.models.Playlist || mongoose.model("Playlist", PlaylistSchema);

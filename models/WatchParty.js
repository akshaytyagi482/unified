import mongoose from "mongoose";

/**
 * A Watch Party — up to 30 people watch one video together. The host
 * broadcasts a shared "anchor" position, but each member keeps personal
 * playback (their own captions, quality and speed) client-side, so this
 * schema only tracks membership + the shared anchor, never per-user prefs.
 */
const WatchPartySchema = new mongoose.Schema(
  {
    video: { type: mongoose.Schema.Types.ObjectId, ref: "Video" },
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    capacity: { type: Number, default: 30, max: 30 },
    anchorSeconds: { type: Number, default: 0 },
    isPlaying: { type: Boolean, default: true },
    live: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.WatchParty ||
  mongoose.model("WatchParty", WatchPartySchema);

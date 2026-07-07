import mongoose from "mongoose";

/**
 * Friend graph. `status` moves pending -> accepted; either side can block.
 * Presence ("online" + "watching X") is read from Redis, not stored here.
 */
const FriendshipSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    addressee: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    status: { type: String, enum: ["pending", "accepted", "blocked"], default: "pending" },
  },
  { timestamps: true }
);
FriendshipSchema.index({ requester: 1, addressee: 1 }, { unique: true });

export default mongoose.models.Friendship || mongoose.model("Friendship", FriendshipSchema);

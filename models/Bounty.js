import mongoose from "mongoose";

/**
 * Bounty Boards — fans submit and upvote video ideas for a creator,
 * forming a direct request -> production feedback loop.
 */
const BountySchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    detail: String,
    creatorHandle: { type: String, index: true },
    submittedBy: String,
    submitterAvatar: String,
    votes: { type: Number, default: 0 },
    voterIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    voters: [String], // handles that upvoted
    status: {
      type: String,
      enum: ["open", "in-production", "fulfilled"],
      default: "open",
    },
    creatorNote: String,
  },
  { timestamps: true }
);

export default mongoose.models.Bounty || mongoose.model("Bounty", BountySchema);

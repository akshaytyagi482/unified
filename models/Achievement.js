import mongoose from "mongoose";

/**
 * Catalog of gamification achievements. Split by audience so viewers and
 * creators earn different sets (viewer: hours watched, parties hosted;
 * creator: subscriber + view milestones), both surfaced on profiles.
 */
const AchievementSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true },
    audience: { type: String, enum: ["viewer", "creator"], default: "viewer" },
    title: String,
    description: String,
    icon: String,
    tier: { type: String, enum: ["bronze", "silver", "gold", "teal"], default: "bronze" },
    threshold: Number,
  },
  { timestamps: true }
);

export default mongoose.models.Achievement ||
  mongoose.model("Achievement", AchievementSchema);

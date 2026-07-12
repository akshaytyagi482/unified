import mongoose from "mongoose";

/** A user report on a piece of content or another user. */
const ReportSchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: ["message", "thread", "fanart", "video", "user", "bounty", "comment"], required: true },
    targetId: String,
    context: String, // e.g. club slug or conversation id
    reason: { type: String, maxlength: 500 },
    byHandle: String,
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Report || mongoose.model("Report", ReportSchema);

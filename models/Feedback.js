import mongoose from "mongoose";

const FeedbackSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["bug", "idea", "improvement", "other"], default: "other" },
    message: { type: String, required: true, maxlength: 4000 },
    email: String, // optional reply-to supplied by the user
    fromHandle: String, // session handle, if signed in
    path: String, // page they were on
    userAgent: String,
  },
  { timestamps: true }
);

export default mongoose.models.Feedback || mongoose.model("Feedback", FeedbackSchema);

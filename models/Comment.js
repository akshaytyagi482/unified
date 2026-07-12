import mongoose from "mongoose";

const CommentSchema = new mongoose.Schema(
  {
    video: { type: mongoose.Schema.Types.ObjectId, ref: "Video", index: true },
    videoSlug: { type: String, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: String,
    authorHandle: String,
    authorAvatar: String,
    body: { type: String, required: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment" },
    likeCount: { type: Number, default: 0 },
    likedBy: [String], // handles, so likes are toggleable
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Comment || mongoose.model("Comment", CommentSchema);

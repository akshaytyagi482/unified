import mongoose from "mongoose";

/**
 * Direct messages and group chats (up to 30 members; 60 for VIP).
 * `kind` distinguishes a 1:1 DM from a named group thread.
 */
const LineSchema = new mongoose.Schema(
  {
    id: { type: String, index: true }, // stable client-facing id (same in dev + DB)
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    authorName: String,
    body: String,
    kind: { type: String, enum: ["text", "video", "sticker", "media"], default: "text" },
    videoId: String, // YouTube id when kind === "video"
    sticker: String, // sticker key/emoji when kind === "sticker"
    mediaUrl: String, // approved https image/GIF URL when kind === "media"
    replyTo: { id: String, authorName: String, body: String },
    reactions: [{ emoji: String, handles: [String] }],
    pinned: { type: Boolean, default: false },
    deletedFor: [String],
    readBy: [{ handle: String, at: Date }],
    edited: { type: Boolean, default: false },
    at: { type: Date, default: Date.now },
  },
  { _id: true }
);

const MessageThreadSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["dm", "group"], default: "dm" },
    title: String, // group name (unused for DMs)
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    memberHandles: [String], // handle-based membership (no user lookup needed)
    // A DM can be removed from one person's inbox without removing either
    // participant from the conversation. A new message clears this list.
    hiddenFor: [String],
    capacity: { type: Number, default: 30 },
    lines: [LineSchema],
  },
  { timestamps: true }
);

export default mongoose.models.MessageThread ||
  mongoose.model("MessageThread", MessageThreadSchema);

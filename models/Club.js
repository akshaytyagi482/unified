import mongoose from "mongoose";

/** Channel Clubs — public community spaces attached to a creator. */
const ReplySchema = new mongoose.Schema(
  { author: String, authorHandle: String, body: String, parentId: String, at: { type: Date, default: Date.now } },
  { _id: true }
);

const ThreadSchema = new mongoose.Schema(
  {
    author: String,
    authorHandle: String, // who posted (for edit/delete permission)
    authorAvatar: String,
    body: String,
    title: String,
    kind: { type: String, enum: ["text", "link", "image"], default: "text" },
    url: String,
    imageUrl: String,
    likes: { type: Number, default: 0 },
    score: Number,
    likedBy: [String],
    upvotedBy: [String],
    downvotedBy: [String],
    replies: [ReplySchema],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const FanArtSchema = new mongoose.Schema(
  {
    author: String,
    authorHandle: String,
    image: String,
    caption: String,
    likes: { type: Number, default: 0 },
    likedBy: [String],
  },
  { _id: true }
);

const ClubSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true, index: true },
    name: { type: String, required: true },
    creatorHandle: String, // owner: can moderate/delete content + the club
    banner: String,
    accent: String,
    description: String,
    memberCount: { type: Number, default: 0 },
    members: [String],
    threads: [ThreadSchema],
    fanArt: [FanArtSchema],
  },
  { timestamps: true }
);

export default mongoose.models.Club || mongoose.model("Club", ClubSchema);

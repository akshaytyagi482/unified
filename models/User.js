import mongoose from "mongoose";

/**
 * A YouToo account. Deliberately holds BOTH a viewer identity and an
 * optional creator/channel identity — but the UI keeps them on separate
 * surfaces (viewer profile at /u/[handle] vs. Creator Studio at /studio),
 * matching the "separated profiles" pillar of the brief.
 */
const AchievementRefSchema = new mongoose.Schema(
  {
    key: String,
    unlockedAt: { type: Date, default: Date.now },
    progress: { type: Number, default: 0 }, // 0..100
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    handle: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    avatar: String,
    bio: String,
    presence: {
      type: String,
      enum: ["watching", "online", "idle", "offline"],
      default: "offline",
    },
    watchingVideo: { type: mongoose.Schema.Types.ObjectId, ref: "Video" },
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    subscriptions: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    playlists: [
      {
        title: String,
        videoIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Video" }],
      },
    ],
    achievements: [AchievementRefSchema],
    interests: [{ type: String, enum: ["anime", "kpop", "gaming", "movies", "sports", "music", "study"] }],
    onboardingCompleted: { type: Boolean, default: false },
    // Monetization: YouToo VIP replaces the classic subscription.
    isVip: { type: Boolean, default: false },
    theme: { type: String, enum: ["teal", "gold"], default: "teal" },
    // Creator side (only populated for channels).
    isCreator: { type: Boolean, default: false },
    subscriberCount: { type: Number, default: 0 },
    hoursWatched: { type: Number, default: 0 },
    // Achievement counters (viewer track).
    reactionsCount: { type: Number, default: 0 }, // timestamp reactions left
    partiesHosted: { type: Number, default: 0 }, // watch parties started
    partiesJoined: { type: Number, default: 0 }, // watch parties joined via invite
    partyHours: { type: Number, default: 0 }, // time spent inside watch parties
    categoriesWatched: [String], // distinct category keys ever watched
    // Privacy: broadcast what I'm watching to friends (the concept's opt-in).
    shareWatching: { type: Boolean, default: true },
    // Recently watched (newest first, capped at 50). Private to the owner.
    history: [
      {
        _id: false,
        slug: String,
        title: String,
        thumbnail: String,
        position: { type: Number, default: 0 }, // seconds — resume point
        duration: { type: Number, default: 0 }, // seconds — for progress %
        at: { type: Date, default: Date.now },
      },
    ],
    // Auth + profile customization
    passwordHash: String, // scrypt hash for email/password accounts
    email: { type: String, unique: true, sparse: true }, // OAuth / contact email
    googleId: { type: String, unique: true, sparse: true }, // Google (covers YouTube) sub
    blocked: [String], // handles this user has blocked
    emailVerified: { type: Boolean, default: false },
    verifyToken: String,
    verifyTokenExp: Date,
    resetToken: String,
    resetTokenExp: Date,
    isAdmin: { type: Boolean, default: false }, // can access the moderation queue
    banned: { type: Boolean, default: false }, // suspended by moderation
    backgroundStyle: String, // preset home backdrop key/gradient
    backgroundImageUrl: String, // custom uploaded home background
    borderStyle: { type: String, default: null }, // VIP animated profile border
    classicSkin: { type: Boolean, default: false }, // VIP "classic YouTube" skin
    categoriesDefault: [String], // creator default categories
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);

/**
 * Seed the database from lib/seedData.js.
 * Usage:  MONGODB_URI="mongodb://127.0.0.1:27017/youtoo" npm run seed
 *
 * Safe to re-run: it clears the seeded collections first. Requires a
 * reachable MongoDB; if MONGODB_URI is unset it exits with a hint.
 */
import "dotenv/config";
import mongoose from "mongoose";
import { users, videos, bounties, achievements } from "../lib/seedData.js";
import { CATEGORIES } from "../lib/categories.js";

// Import models (they self-register on the mongoose instance).
// NOTE: clubs are deliberately NOT seeded — only real, user-created clubs
// should ever exist (and this script must never wipe them).
import User from "../models/User.js";
import Video from "../models/Video.js";
import Bounty from "../models/Bounty.js";
import Achievement from "../models/Achievement.js";
import Category from "../models/Category.js";

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("✗ MONGODB_URI is not set. Add it to .env (see .env.example).");
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log("→ connected");

  await Promise.all([
    User.deleteMany({}),
    Video.deleteMany({}),
    Bounty.deleteMany({}),
    Achievement.deleteMany({}),
    Category.deleteMany({}),
  ]);
  console.log("→ cleared collections");

  // Users first so we can wire channel references onto videos.
  const userDocs = await User.insertMany(users);
  const byHandle = Object.fromEntries(userDocs.map((u) => [u.handle, u]));

  const videoDocs = videos.map((v) => {
    const ch = byHandle[v.channelHandle];
    return { ...v, channel: ch?._id, channelName: ch?.name };
  });

  await Video.insertMany(videoDocs);
  await Bounty.insertMany(bounties);
  await Achievement.insertMany(achievements);
  await Category.insertMany(CATEGORIES);

  console.log(
    `✓ seeded: ${userDocs.length} users, ${videoDocs.length} videos, ${bounties.length} bounties, ${achievements.length} achievements, ${CATEGORIES.length} categories (clubs untouched)`
  );
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

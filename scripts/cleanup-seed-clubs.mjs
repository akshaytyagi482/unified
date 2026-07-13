/**
 * One-time cleanup: remove the three demo clubs an earlier `npm run seed`
 * put in the database, so only real user-created clubs remain.
 *
 *   MONGODB_URI="..." node scripts/cleanup-seed-clubs.mjs
 */
import "dotenv/config";
import mongoose from "mongoose";
import Club from "../models/Club.js";

const SEED_SLUGS = ["orbit-lab-club", "tastebud-kitchen", "trailhead-basecamp"];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("✗ MONGODB_URI is not set.");
    process.exit(1);
  }
  await mongoose.connect(uri);
  const { deletedCount } = await Club.deleteMany({ slug: { $in: SEED_SLUGS } });
  console.log(`✓ removed ${deletedCount} seed club(s). Real clubs untouched.`);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });

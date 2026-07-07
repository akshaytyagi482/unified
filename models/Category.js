import mongoose from "mongoose";

/**
 * Video categories. Creators pick one; viewers can now SEE it as an icon badge
 * on each video (new vs. classic YouTube). Seeded from a fixed list.
 */
const CategorySchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, index: true },
  label: { type: String, required: true },
  icon: String, // emoji or icon key rendered as the category badge
});

export default mongoose.models.Category || mongoose.model("Category", CategorySchema);

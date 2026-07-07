import mongoose from "mongoose";

/** A per-user notification (friend requests, replies, invites, etc.). */
const NotificationSchema = new mongoose.Schema(
  {
    toHandle: { type: String, index: true },
    kind: String, // friend | reply | invite | system
    text: String,
    link: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Notification || mongoose.model("Notification", NotificationSchema);

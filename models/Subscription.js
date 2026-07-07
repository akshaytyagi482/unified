import mongoose from "mongoose";

const SubscriptionSchema = new mongoose.Schema(
  {
    subscriberHandle: { type: String, required: true, index: true },
    channelId: { type: String, required: true, index: true },
    channelTitle: String,
    channelAvatar: String,
    subscriberCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

SubscriptionSchema.index({ subscriberHandle: 1, channelId: 1 }, { unique: true });

export default mongoose.models.Subscription || mongoose.model("Subscription", SubscriptionSchema);

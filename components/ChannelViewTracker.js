"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

export default function ChannelViewTracker({ channelId, channelTitle, subscriberCount }) {
  useEffect(() => {
    posthog.capture("channel_opened", { channelId, channelTitle, subscriberCount });
  }, [channelId, channelTitle, subscriberCount]);
  return null;
}

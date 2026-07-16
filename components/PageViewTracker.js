"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const getDevice = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
    ? "mobile"
    : "desktop";

export default function PageViewTracker() {
  useEffect(() => {
    posthog.capture("homepage_view", { device: getDevice() });
  }, []);
  return null;
}

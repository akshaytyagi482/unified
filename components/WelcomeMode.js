"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

// This is mounted only by /welcome. It never changes the shared app layout
// for any other route, and removes its marker when the route unmounts.
export default function WelcomeMode() {
  useEffect(() => {
    document.body.dataset.welcome = "true";
    posthog.capture("tour_started");
    let scrolledHalf = false;
    let completed = false;
    const trackProgress = () => {
      const root = document.documentElement;
      const range = Math.max(1, root.scrollHeight - window.innerHeight);
      const progress = Math.min(1, window.scrollY / range);
      if (progress >= 0.5 && !scrolledHalf) {
        scrolledHalf = true;
        posthog.capture("tour_scrolled_50");
      }
      if (progress >= 0.95 && !completed) {
        completed = true;
        posthog.capture("tour_completed");
      }
    };
    window.addEventListener("scroll", trackProgress, { passive: true });
    trackProgress();
    return () => {
      window.removeEventListener("scroll", trackProgress);
      delete document.body.dataset.welcome;
    };
  }, []);
  return null;
}

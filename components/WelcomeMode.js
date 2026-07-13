"use client";

import { useEffect } from "react";

// This is mounted only by /welcome. It never changes the shared app layout
// for any other route, and removes its marker when the route unmounts.
export default function WelcomeMode() {
  useEffect(() => {
    document.body.dataset.welcome = "true";
    return () => { delete document.body.dataset.welcome; };
  }, []);
  return null;
}

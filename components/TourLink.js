"use client";

import posthog from "posthog-js";
import Link from "next/link";

export default function TourLink({ href, children, ...props }) {
  return (
    <Link href={href} onClick={() => posthog.capture("tour_clicked")} {...props}>
      {children}
    </Link>
  );
}

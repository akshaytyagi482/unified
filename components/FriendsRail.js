"use client";

import { useEffect, useState } from "react";
import FriendsPanel from "./FriendsPanel";

/**
 * Global Friends Drawer — the right-side panel for global online/offline
 * friend status, independent of any watch party. Toggled from the Nav's
 * Friends button (dispatches `youtoo:toggle-friends`), and slides in from the
 * right. It intentionally lives BELOW the Active Party Panel in z-index so a
 * maximized party overlays it rather than forcing it closed.
 */
export default function FriendsRail() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onToggle = () => setOpen((v) => !v);
    window.addEventListener("youtoo:toggle-friends", onToggle);
    return () => window.removeEventListener("youtoo:toggle-friends", onToggle);
  }, []);

  return (
    <aside className={`friends-drawer ${open ? "open" : ""}`} aria-hidden={!open}>
      <FriendsPanel />
    </aside>
  );
}

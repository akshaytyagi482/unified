"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Two-step destructive action: first click arms ("are you sure" state),
 * second click within a few seconds fires. Replaces window.confirm() so
 * destructive flows match the app's design instead of a browser dialog.
 */
export default function ConfirmButton({ onConfirm, children, confirmLabel = "Confirm?", className, style, resetMs = 4000 }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const click = () => {
    if (armed) { clearTimeout(timer.current); setArmed(false); onConfirm(); return; }
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), resetMs);
  };
  return (
    <button onClick={click} className={className} style={{ ...style, ...(armed ? { background: "var(--coral)", color: "#fff", border: "1px solid var(--coral)" } : {}) }}>
      {armed ? confirmLabel : children}
    </button>
  );
}

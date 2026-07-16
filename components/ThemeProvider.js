"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { backdropCss } from "@/lib/backdrops";
import posthog from "posthog-js";

/**
 * Holds the VIP + theme state for the whole client tree and performs the
 * signature Teal <-> Gold morph by toggling data-theme on <body> and adding
 * a short-lived .morphing class so the recolor animates. State is mirrored to
 * localStorage for instant paint and to the account (PATCH /api/me) so it
 * follows the user across devices — the account wins when signed in. The
 * saved home backdrop is applied here too, so it shows on every page.
 */
const ThemeCtx = createContext(null);

export function applyBackdrop({ backgroundImageUrl, backgroundStyle } = {}) {
  const css = backgroundImageUrl ? `center/cover fixed url(${JSON.stringify(backgroundImageUrl)})` : backdropCss(backgroundStyle);
  document.body.style.background = css || "";
}

export function ThemeProvider({ children }) {
  const [isVip, setIsVip] = useState(false);
  const [theme, setTheme] = useState("teal");
  const [signedIn, setSignedIn] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem("youtoo:vip") === "1";
      const t = localStorage.getItem("youtoo:theme") || "teal";
      setIsVip(v);
      setTheme(t);
    } catch {}
    fetch("/api/me", { credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        const u = d?.user;
        if (!u?.handle) return;
        setSignedIn(true);
        if (u.theme === "teal" || u.theme === "gold") setTheme(u.theme);
        if (typeof u.isVip === "boolean") setIsVip(u.isVip);
        if (u.backgroundImageUrl || u.backgroundStyle) applyBackdrop(u);
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; });
  }, []);

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("youtoo:theme", theme);
      localStorage.setItem("youtoo:vip", isVip ? "1" : "0");
    } catch {}
  }, [theme, isVip]);

  const persist = useCallback((patch) => {
    if (!signedIn) return;
    fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(patch) }).catch(() => {});
  }, [signedIn]);

  const morph = useCallback((next) => {
    document.body.classList.add("morphing");
    setTheme(next);
    persist({ theme: next });
    posthog.capture("theme_changed", { theme: next });
    window.setTimeout(() => document.body.classList.remove("morphing"), 750);
  }, [persist]);

  const goVip = useCallback(() => {
    setIsVip(true);
    persist({ isVip: true });
    morph("gold");
  }, [morph, persist]);

  const toggleTheme = useCallback(() => {
    morph(theme === "gold" ? "teal" : "gold");
  }, [theme, morph]);

  return (
    <ThemeCtx.Provider value={{ isVip, theme, goVip, toggleTheme, setIsVip }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useTheme must be used inside <ThemeProvider>");
  return ctx;
}

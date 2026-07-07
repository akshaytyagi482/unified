"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/**
 * Holds the VIP + theme state for the whole client tree and performs the
 * signature Teal <-> Gold morph by toggling data-theme on <body> and adding
 * a short-lived .morphing class so the recolor animates. State is mirrored to
 * localStorage so the choice survives reloads.
 */
const ThemeCtx = createContext(null);

export function ThemeProvider({ children }) {
  const [isVip, setIsVip] = useState(false);
  const [theme, setTheme] = useState("teal");

  useEffect(() => {
    try {
      const v = localStorage.getItem("youtoo:vip") === "1";
      const t = localStorage.getItem("youtoo:theme") || "teal";
      setIsVip(v);
      setTheme(t);
    } catch {}
  }, []);

  useEffect(() => {
    document.body.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("youtoo:theme", theme);
      localStorage.setItem("youtoo:vip", isVip ? "1" : "0");
    } catch {}
  }, [theme, isVip]);

  const morph = useCallback((next) => {
    document.body.classList.add("morphing");
    setTheme(next);
    window.setTimeout(() => document.body.classList.remove("morphing"), 750);
  }, []);

  const goVip = useCallback(() => {
    setIsVip(true);
    morph("gold");
  }, [morph]);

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

"use client";

import { useEffect, useState } from "react";
import { BACKDROPS } from "@/lib/backdrops";
import { applyBackdrop } from "@/components/ThemeProvider";
import { fileToResizedDataUrl } from "@/lib/clientImage";

const FILTERS = [
  ["None", "none"],
  ["Mono", "grayscale(1) contrast(1.05)"],
  ["Negative", "invert(1) hue-rotate(180deg)"],
  ["Warm", "sepia(.35) saturate(1.4)"],
  ["Vivid", "saturate(1.8) contrast(1.1)"],
  ["Noir", "grayscale(1) contrast(1.5) brightness(.9)"],
];
const SAMPLE = "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=300&q=70";

export default function CustomizePage() {
  const [me, setMe] = useState(null);
  const [bgKey, setBgKey] = useState("");
  const [customImage, setCustomImage] = useState("");
  const [shareWatching, setShareWatching] = useState(true);
  const [note, setNote] = useState("");

  useEffect(() => {
    fetch("/api/me", { credentials: "same-origin" }).then((r) => r.json()).then((d) => {
      const u = d?.user;
      setMe(u || null);
      if (u?.backgroundStyle) setBgKey(u.backgroundStyle);
      if (u?.backgroundImageUrl) setCustomImage(u.backgroundImageUrl);
      if (u) setShareWatching(u.shareWatching !== false);
    }).catch(() => {});
  }, []);

  async function save(patch) {
    if (!me?.handle) { setNote("Sign in to keep this across visits."); return; }
    const d = await fetch("/api/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(patch) }).then((r) => r.json()).catch(() => ({}));
    setNote(d.ok ? "Saved to your account." : d.error || "Could not save.");
    setTimeout(() => setNote(""), 3000);
  }

  function pickPreset(key) {
    setBgKey(key);
    setCustomImage("");
    applyBackdrop({ backgroundStyle: key });
    save({ backgroundStyle: key, backgroundImageUrl: "" });
  }

  async function pickImage(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const dataUrl = await fileToResizedDataUrl(f, { maxDim: 1280, maxBytes: 220000 });
      setCustomImage(dataUrl);
      setBgKey("");
      applyBackdrop({ backgroundImageUrl: dataUrl });
      save({ backgroundImageUrl: dataUrl, backgroundStyle: "" });
    } catch (err) {
      setNote(err.message || "Could not read that image.");
    }
  }

  function clearBackdrop() {
    setBgKey("");
    setCustomImage("");
    applyBackdrop({});
    save({ backgroundStyle: "", backgroundImageUrl: "" });
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Customize</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        Make YouToo yours. {me?.handle ? "Choices save to your account." : "Sign in and your choices follow you everywhere."}
      </p>

      <div className="card mt-6 p-5">
        <div className="font-display text-lg font-bold">Homepage backdrop</div>
        <div className="mt-3 flex flex-wrap gap-3">
          {BACKDROPS.map((b) => (
            <button key={b.key} title={b.name} onClick={() => pickPreset(b.key)}
              className="h-14 w-20 rounded-xl"
              style={{ background: b.css, border: bgKey === b.key && !customImage ? "2px solid var(--brand)" : "2px solid transparent" }} />
          ))}
          <label className="flex h-14 w-20 cursor-pointer items-center justify-center rounded-xl text-center text-[11px]"
            style={{ border: customImage ? "2px solid var(--brand)" : "2px dashed var(--line-2)", color: "var(--muted)" }}>
            Upload
            <input type="file" accept="image/*" className="hidden" onChange={pickImage} />
          </label>
          {(bgKey || customImage) && (
            <button onClick={clearBackdrop} className="self-center text-xs" style={{ color: "var(--coral)" }}>Reset</button>
          )}
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>Presets or your own image — applied on every page.</p>
        {note && <div className="mt-2 text-xs" style={{ color: "var(--brand)" }}>{note}</div>}
      </div>

      <div className="card mt-5 p-5">
        <div className="font-display text-lg font-bold">Per-video filters</div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>Applied while watching — only you see it.</p>
        <div className="mt-3 flex flex-wrap gap-4">
          {FILTERS.map(([name, css]) => (
            <div key={name} className="text-center">
              <div className="h-14 w-24 rounded-lg bg-cover" style={{ backgroundImage: `url(${SAMPLE})`, filter: css }} />
              <div className="mt-1.5 text-[11px]" style={{ color: "var(--muted)" }}>{name}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-5 p-5">
        <div className="font-display text-lg font-bold">Privacy</div>
        <label className="mt-3 flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={shareWatching}
            onChange={(e) => { const v = e.target.checked; setShareWatching(v); save({ shareWatching: v }); }}
            className="h-4 w-4 accent-[var(--brand)]"
          />
          <span className="text-sm">Share what I&apos;m watching with friends</span>
        </label>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
          When on, friends see the video you&apos;re watching and can join you. When off, you just show as online.
        </p>
      </div>

      <div className="card mt-5 p-5">
        <div className="font-display text-lg font-bold">Interface theme</div>
        <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
          Electric Teal is the YouToo identity — the palette the whole interface is built around.
        </p>
        <div className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
          More interface themes are on the roadmap.
        </div>
      </div>
    </div>
  );
}

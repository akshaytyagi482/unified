"use client";

import { useState } from "react";

const BACKDROPS = [
  ["Reef", "linear-gradient(135deg,#071310,#0b2b26)"],
  ["Dusk", "linear-gradient(135deg,#0a0f1e,#241033)"],
  ["Ember", "linear-gradient(135deg,#160b07,#2b1305)"],
  ["Mono", "linear-gradient(135deg,#0a0a0a,#1a1a1a)"],
  ["Ocean", "linear-gradient(135deg,#04121e,#052b3a)"],
];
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
  const [bg, setBg] = useState(0);
  const [custom, setCustom] = useState(null);

  function applyBg(css) {
    document.body.style.background = css;
  }
  function pickImage(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setCustom(url);
    document.body.style.background = `center/cover url(${url})`;
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold">Customize</h1>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        Make YouToo yours. The red-to-teal shift is just the start.
      </p>

      <div className="card mt-6 p-5">
        <div className="font-display text-lg font-bold">Homepage backdrop</div>
        <div className="mt-3 flex flex-wrap gap-3">
          {BACKDROPS.map(([name, css], i) => (
            <button key={name} title={name} onClick={() => { setBg(i); setCustom(null); applyBg(css); }}
              className="h-14 w-20 rounded-xl"
              style={{ background: css, border: bg === i && !custom ? "2px solid var(--brand)" : "2px solid transparent" }} />
          ))}
          <label className="flex h-14 w-20 cursor-pointer items-center justify-center rounded-xl text-center text-[11px]"
            style={{ border: custom ? "2px solid var(--brand)" : "2px dashed var(--line-2)", color: "var(--muted)" }}>
            Upload
            <input type="file" accept="image/*" className="hidden" onChange={pickImage} />
          </label>
        </div>
        <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>Presets or your own image — exactly like the concept.</p>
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

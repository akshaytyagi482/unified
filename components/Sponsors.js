"use client";

import { useEffect, useRef, useState } from "react";

function Frame({ slot, width, height }) {
  return (
    <div className="mx-auto text-center" style={{ width, maxWidth: "100%" }}>
      <span className="text-[11px]" style={{ color: "var(--muted)" }}>Advertisement</span>
      <iframe
        title="Advertisement from Adsterra"
        src={`/sponsor-frame/${slot}`}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="origin"
        loading="lazy"
        width={width}
        height={height}
        className="block border-0"
      />
    </div>
  );
}

function bannerFor(width) {
  if (width >= 728) return [728, 90];
  if (width >= 468) return [468, 60];
  if (width >= 320) return [320, 50];
  if (width >= 300) return [300, 250];
  return null;
}

export function SponsorSlot({ rail = false }) {
  const box = useRef(null);
  const [size, setSize] = useState(null);
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      const { width, height } = contentRect;
      const next = rail
        ? (width >= 160 && height >= 330 ? [160, height >= 630 ? 600 : 300] : null)
        : bannerFor(width);
      setSize(old => String(old) === String(next) ? old : next);
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [rail]);

  return (
    <div ref={box} className={rail ? "absolute inset-0" : "w-full overflow-hidden"}>
      {size && <Frame slot={size.join("x")} width={size[0]} height={size[1]} />}
    </div>
  );
}

export function SponsoredOffers() {
  const [extra, setExtra] = useState(false);
  return (
    <aside aria-label="Sponsored offers" className="space-y-3">
      <Frame slot={extra ? "offers" : "native"} width="100%" height={extra ? 420 : 280} />
      <div className="flex flex-wrap justify-center gap-4 text-xs" style={{ color: "var(--muted)" }}>
        <a className="underline" href="https://arwf.org/4/b45d1ea22249bdf8e90a455fe239ad0c"
           target="_blank" rel="sponsored noopener noreferrer">Sponsored link ↗</a>
        <button type="button" aria-pressed={extra} onClick={() => setExtra(!extra)}>
          {extra ? "Turn off extra offers" : "Enable extra offers (overlays and popunders)"}
        </button>
      </div>
    </aside>
  );
}

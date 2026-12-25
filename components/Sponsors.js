"use client";

import { useEffect, useRef, useState } from "react";
import { frameProps } from "../sponsor-site/policy.mjs";

const site = process.env.NEXT_PUBLIC_SPONSOR_ORIGIN;

function useParentOrigin() {
  const [origin, setOrigin] = useState(null);
  useEffect(() => setOrigin(window.location.origin), []);
  return origin;
}

function Frame({ placement, width, height }) {
  if (!placement) return null;
  return (
    <div className="mx-auto text-center" style={{ width, maxWidth: "100%" }}>
      <span className="text-[11px]" style={{ color: "var(--muted)" }}>Advertisement</span>
      <iframe
        title="Advertisement from Adsterra"
        {...placement}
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
  const parent = useParentOrigin();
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
      {size && parent && <Frame placement={frameProps(size.join("x"), parent, site)} width={size[0]} height={size[1]} />}
    </div>
  );
}

export function SponsoredOffers() {
  const parent = useParentOrigin();
  const [extra, setExtra] = useState(false);
  const placement = frameProps(extra ? "offers" : "native", parent, site);
  return (
    <aside aria-label="Sponsored offers" className="space-y-3">
      <Frame placement={placement} width="100%" height={extra ? 420 : 280} />
      <div className="flex flex-wrap justify-center gap-4 text-xs" style={{ color: "var(--muted)" }}>
        <a className="underline" href="https://arwf.org/4/b45d1ea22249bdf8e90a455fe239ad0c"
           target="_blank" rel="sponsored noopener noreferrer">Sponsored link ↗</a>
        {placement && <button type="button" aria-pressed={extra} onClick={() => setExtra(!extra)}>
          {extra ? "Turn off extra offers" : "Enable extra offers (overlays and popunders)"}
        </button>}
      </div>
    </aside>
  );
}

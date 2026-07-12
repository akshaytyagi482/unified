import { ImageResponse } from "next/og";

/**
 * Social-share card, rendered to PNG at the edge. Crawlers (Facebook, X,
 * Discord, Slack) don't render SVG og:images — this replaces /og.svg with a
 * real raster image for every page that doesn't provide its own.
 */
export const runtime = "edge";
export const alt = "YouToo — watch together";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #071310 0%, #0b2b26 100%)",
          color: "#eafff9",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 0,
              height: 0,
              borderTop: "28px solid transparent",
              borderBottom: "28px solid transparent",
              borderLeft: "44px solid #06e7c4",
            }}
          />
          <div style={{ fontSize: 72, fontWeight: 800, display: "flex" }}>
            You<span style={{ color: "#06e7c4" }}>too</span>
          </div>
          <div
            style={{
              fontSize: 22,
              letterSpacing: 4,
              padding: "6px 14px",
              borderRadius: 8,
              background: "rgba(6,231,196,0.12)",
              color: "#06e7c4",
            }}
          >
            BETA
          </div>
        </div>
        <div style={{ marginTop: 48, fontSize: 44, fontWeight: 700, lineHeight: 1.25, maxWidth: 900 }}>
          Everything you watched. Now with everyone you watch it with.
        </div>
        <div style={{ marginTop: 28, fontSize: 26, color: "#8fb5ab", maxWidth: 880 }}>
          Watch parties · live presence · channel clubs · bounty boards · timestamp reactions
        </div>
      </div>
    ),
    { ...size }
  );
}

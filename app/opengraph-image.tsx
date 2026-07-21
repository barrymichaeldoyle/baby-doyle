import { ImageResponse } from "next/og";

// Social share preview (Open Graph + Twitter). Rendered at build via satori.
// Note: satori supports flexbox + a subset of CSS only, and emoji may not
// render, so the heart is drawn as inline SVG.

export const alt = "Baby Doyle: guess when he'll arrive!";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(150deg, #60a5fa 0%, #93c5fd 45%, #bfdbfe 100%)",
        color: "#1e293b",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <svg width="84" height="84" viewBox="0 0 32 32">
          <path
            d="M16 27s-9-5.6-9-12.2A5.2 5.2 0 0 1 16 11a5.2 5.2 0 0 1 9 3.8C25 21.4 16 27 16 27z"
            fill="#1d4ed8"
          />
        </svg>
        <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2 }}>Baby Doyle</span>
        <svg width="84" height="84" viewBox="0 0 32 32">
          <path
            d="M16 27s-9-5.6-9-12.2A5.2 5.2 0 0 1 16 11a5.2 5.2 0 0 1 9 3.8C25 21.4 16 27 16 27z"
            fill="#1d4ed8"
          />
        </svg>
      </div>
      <div style={{ fontSize: 40, fontWeight: 600, color: "#1d4ed8", marginTop: 12 }}>
        Guess the day &amp; time he arrives
      </div>
      <div style={{ fontSize: 30, color: "#475569", marginTop: 24 }}>
        Due 9 September 2026 · Name revealed at birth
      </div>
    </div>,
    size,
  );
}

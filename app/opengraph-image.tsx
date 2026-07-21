import { ImageResponse } from "next/og";

// Social share preview (Open Graph + Twitter). Rendered at build via satori.
// Note: satori supports flexbox + a subset of CSS only, and emoji may not
// render, so the hearts and clouds are drawn as shapes/inline SVG.

export const alt = "Baby Doyle: guess when he'll arrive!";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function Heart({ s }: { s: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32">
      <path
        d="M16 27s-9-5.6-9-12.2A5.2 5.2 0 0 1 16 11a5.2 5.2 0 0 1 9 3.8C25 21.4 16 27 16 27z"
        fill="#1d4ed8"
      />
    </svg>
  );
}

// A soft cloud. All shapes live in one <svg> so their opaque whites merge into a
// single silhouette; fading the whole svg then avoids seams where they overlap
// (satori applies `opacity` per element, so a group of translucent divs would
// show brighter overlaps).
function Cloud({ top, left, scale }: { top: number; left: number; scale: number }) {
  return (
    <svg
      width={240 * scale}
      height={130 * scale}
      viewBox="0 0 240 130"
      style={{ position: "absolute", top, left, opacity: 0.5 }}
    >
      <ellipse cx="120" cy="106" rx="116" ry="24" fill="#ffffff" />
      <circle cx="66" cy="76" r="40" fill="#ffffff" />
      <circle cx="114" cy="64" r="52" fill="#ffffff" />
      <circle cx="166" cy="82" r="44" fill="#ffffff" />
    </svg>
  );
}

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        position: "relative",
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
      <Cloud top={64} left={104} scale={1.05} />
      <Cloud top={430} left={868} scale={1.2} />

      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <Heart s={84} />
        <span style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2 }}>Baby Doyle</span>
        <Heart s={84} />
      </div>
      <div style={{ fontSize: 40, fontWeight: 600, color: "#1d4ed8", marginTop: 12 }}>
        Guess the day &amp; time he arrives
      </div>
      <div style={{ fontSize: 30, color: "#475569", marginTop: 24 }}>
        Due 9 September 2026 · Name revealed at birth
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 44,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          fontSize: 26,
          fontWeight: 600,
          color: "#1e40af",
          opacity: 0.85,
        }}
      >
        baby.barrymichaeldoyle.com
      </div>
    </div>,
    size,
  );
}

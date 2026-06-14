import { ImageResponse } from "next/og";

// Dynamic Open Graph / Twitter share card. Next wires the og:image and
// twitter:image tags automatically from this file convention.
// Kept Latin-only on purpose: ImageResponse's default font has no CJK glyphs,
// and the Japanese title/description live in the HTML meta (layout.tsx) which
// render fine in the share card text. This image is just the brand visual.
export const alt = "Mooncook — turn any recipe into a shoppable list";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "96px",
        background: "#fbfaf7",
        color: "#2b2622",
        fontFamily: "sans-serif",
      }}
    >
      {/* brand mark */}
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 999,
            background: "#e8623d",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#ffffff",
            fontSize: 52,
            fontWeight: 800,
          }}
        >
          M
        </div>
        <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -1 }}>
          Mooncook
        </div>
      </div>

      {/* tagline */}
      <div
        style={{
          marginTop: 48,
          fontSize: 52,
          lineHeight: 1.25,
          fontWeight: 700,
          maxWidth: 880,
        }}
      >
        Turn any recipe into a shoppable list, store by store.
      </div>
      <div style={{ marginTop: 24, fontSize: 30, color: "#7d756c" }}>
        Japan-only conversational shopping agent
      </div>

      {/* accent rule */}
      <div
        style={{
          marginTop: 56,
          width: 160,
          height: 8,
          borderRadius: 999,
          background: "#e8623d",
        }}
      />
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og";

export const alt = "Dvaput – polovna odjeća";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Kartica za dijeljenje linka (WhatsApp, Facebook, Viber…): znak, ime i slogan
export default function OpengraphImage() {
  const ring = { position: "absolute", top: 0, width: 150, height: 150, borderRadius: 999, border: "26px solid #0a0a0a" } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fff", gap: 48 }}>
        <div style={{ display: "flex", position: "relative", width: 240, height: 150 }}>
          <div style={{ ...ring, left: 0 }} />
          <div style={{ ...ring, left: 90 }} />
        </div>
        <div style={{ display: "flex", fontSize: 96, fontWeight: 700, letterSpacing: -4, color: "#0a0a0a" }}>dvaput</div>
        <div style={{ display: "flex", fontSize: 36, color: "#7a7a7a" }}>Polovna odjeća, drugi život.</div>
      </div>
    ),
    size,
  );
}

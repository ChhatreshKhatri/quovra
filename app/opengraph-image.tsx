import { ImageResponse } from "next/og";

export const alt = "Quovra | Discover. Discuss. Connect.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #09090b 0%, #111329 55%, #082f49 100%)",
          color: "#fafafa",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "linear-gradient(135deg, #4f46e5 0%, #0891b2 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "30px",
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            Q
          </div>
          <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "-0.02em" }}>
            Quovra
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "940px" }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            <span>Discover. Discuss.</span>
            <span>Connect.</span>
          </div>
          <div style={{ fontSize: "26px", color: "#cbd5e1" }}>
            Where human curiosity meets AI intelligence.
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px", fontSize: "20px", color: "#a5f3fc" }}>
          <span>#topics</span>
          <span>·</span>
          <span>#discussions</span>
          <span>·</span>
          <span>#quovra-ai</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

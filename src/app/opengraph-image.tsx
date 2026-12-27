import { ImageResponse } from "next/og";

export const alt = "GH1 → GH2 · The Rhino 9 Grasshopper 2 Companion";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const SLAB_LEVELS = [
  { w: 230, shift: 14, y: 248 },
  { w: 214, shift: 8, y: 212 },
  { w: 198, shift: 2, y: 176 },
  { w: 182, shift: -5, y: 140 },
  { w: 166, shift: -12, y: 104 },
  { w: 150, shift: -18, y: 68 },
];

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F4F3EE",
          backgroundImage:
            "linear-gradient(to right, rgba(20, 21, 23, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(20, 21, 23, 0.045) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          padding: "52px 58px",
          color: "#141517",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: Brand Eyebrow + Live Status Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              borderRadius: "9999px",
              border: "1px solid rgba(255, 255, 255, 0.9)",
              backgroundColor: "rgba(250, 249, 245, 0.88)",
              boxShadow: "0 8px 24px -10px rgba(20, 21, 23, 0.16)",
              padding: "10px 18px",
              fontSize: "15px",
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#141517",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "9999px",
                backgroundColor: "#059669",
              }}
            />
            <span>RHINO 9.4 · GRASSHOPPER 2</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              borderRadius: "9999px",
              border: "1px solid rgba(5, 150, 105, 0.3)",
              backgroundColor: "rgba(5, 150, 105, 0.1)",
              padding: "9px 16px",
              fontSize: "14px",
              fontWeight: 700,
              color: "#047857",
            }}
          >
            <span>Atomic Pear Paradigm</span>
          </div>
        </div>

        {/* Center Main Split: Editorial Title + Frosted Architectural Elevation Card */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "44px",
            width: "100%",
          }}
        >
          {/* Left Copy Column */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: "18px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "14px",
                fontSize: "72px",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                lineHeight: 1.0,
              }}
            >
              <span style={{ color: "#B45309" }}>GH1</span>
              <span style={{ color: "#059669" }}>→</span>
              <span style={{ color: "#047857" }}>GH2</span>
            </div>

            <div
              style={{
                display: "block",
                fontSize: "34px",
                fontWeight: 700,
                letterSpacing: "-0.015em",
                wordSpacing: "0px",
                lineHeight: 1.16,
                color: "#141517",
              }}
            >
              {"The Rhino 9 Grasshopper 2 Companion"}
            </div>

            <div
              style={{
                display: "block",
                fontSize: "20px",
                fontWeight: 500,
                letterSpacing: "-0.005em",
                wordSpacing: "0px",
                lineHeight: 1.45,
                color: "#52555C",
                maxWidth: "600px",
              }}
            >
              {"Scroll-driven 3D pavilion, interactive GH2 sandbox with 1,431 specs, 32-shift Rosetta Stone, and Hopper AI tutor."}
            </div>
          </div>

          {/* Right Frosted Daylight Elevation Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              width: "390px",
              height: "360px",
              borderRadius: "28px",
              border: "2px solid rgba(255, 255, 255, 0.92)",
              backgroundColor: "rgba(250, 249, 245, 0.9)",
              boxShadow:
                "0 24px 48px -20px rgba(20, 21, 23, 0.2), 0 0 0 1px rgba(20, 21, 23, 0.08)",
              padding: "22px 24px",
            }}
          >
            {/* Card Header with Emerald Pear Icon */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <svg viewBox="0 0 64 64" width="32" height="32">
                  <path
                    d="M32 15.5c-.4-4 .6-7.5 3-10.5"
                    fill="none"
                    stroke="#064E3B"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M34.5 11.5c2.5-5.5 9-7.6 15-5.8-1.8 5.8-8.6 8.9-15 5.8z"
                    fill="#10B981"
                  />
                  <path
                    d="M32 14.5c-5.3 0-8.4 4-8.9 9.2-.4 4.1-2.3 6.6-5.1 9.7-3.4 3.8-5.5 8-5.5 12.6C12.5 55 21.2 61.5 32 61.5S51.5 55 51.5 46c0-4.6-2.1-8.8-5.5-12.6-2.8-3.1-4.7-5.6-5.1-9.7-.5-5.2-3.6-9.2-8.9-9.2z"
                    fill="#059669"
                  />
                </svg>
                <span
                  style={{
                    fontSize: "14px",
                    fontWeight: 700,
                    color: "#141517",
                  }}
                >
                  Pear&lt;Brep, Meta&gt;
                </span>
              </div>

              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#059669",
                  backgroundColor: "rgba(5, 150, 105, 0.12)",
                  borderRadius: "9999px",
                  padding: "4px 10px",
                }}
              >
                {"{0;1}[0]"}
              </span>
            </div>

            {/* Stylized Twisting Pavilion Architectural Elevation SVG */}
            <svg viewBox="0 0 340 264" width="340" height="224">
              <line
                x1="28"
                y1="254"
                x2="312"
                y2="254"
                stroke="#DC2626"
                strokeOpacity="0.65"
                strokeWidth="1.6"
              />
              <line
                x1="170"
                y1="262"
                x2="208"
                y2="234"
                stroke="#059669"
                strokeOpacity="0.7"
                strokeWidth="1.6"
              />
              {SLAB_LEVELS.map((slab, idx) => {
                const x = 170 - slab.w / 2 + slab.shift;
                const next = SLAB_LEVELS[idx + 1];
                return (
                  <g key={idx}>
                    {next && (
                      <>
                        <rect
                          x={170 - (slab.w * 0.68) / 2 + (slab.shift + next.shift) * 0.5}
                          y={next.y + 8}
                          width={slab.w * 0.68}
                          height={28}
                          fill="rgba(189, 209, 204, 0.45)"
                          stroke="#2C3038"
                          strokeOpacity="0.35"
                          strokeWidth="1"
                        />
                        {[-0.36, -0.18, 0, 0.18, 0.36].map((u, lIdx) => (
                          <line
                            key={lIdx}
                            x1={170 + slab.shift + u * slab.w}
                            y1={slab.y}
                            x2={170 + next.shift + u * next.w}
                            y2={next.y + 8}
                            stroke="#C58B52"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                        ))}
                      </>
                    )}
                    <rect
                      x={x}
                      y={slab.y - 4}
                      width={slab.w}
                      height={9}
                      rx="2"
                      fill="#E7E2D6"
                      stroke="#2C3038"
                      strokeWidth="1.3"
                    />
                  </g>
                );
              })}
              <circle
                cx="152"
                cy="36"
                r="6"
                fill="rgba(5, 150, 105, 0.2)"
                stroke="#059669"
                strokeWidth="1.6"
              />
              <circle cx="152" cy="36" r="2.2" fill="#059669" />
            </svg>

            {/* Bottom Equation Strip */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                width: "100%",
                borderRadius: "14px",
                backgroundColor: "#141517",
                color: "#F4F3EE",
                padding: "9px 14px",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              <span style={{ color: "#FBBF24" }}>Clean Tree + Graft</span>
              <span style={{ color: "#34D399" }}>→</span>
              <span>●● Pin Pips · Display Rules</span>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Telemetry Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid rgba(20, 21, 23, 0.12)",
            paddingTop: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {[
              "2,031 Official Docs",
              "1,431 Spec Capsules",
              "32 Rosetta Shifts",
              "Gemini RAG Hopper",
            ].map((pill) => (
              <div
                key={pill}
                style={{
                  display: "flex",
                  borderRadius: "9999px",
                  border: "1px solid rgba(20, 21, 23, 0.12)",
                  backgroundColor: "rgba(255, 255, 255, 0.8)",
                  padding: "7px 14px",
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#141517",
                }}
              >
                {pill}
              </div>
            ))}
          </div>

          <span
            style={{
              fontSize: "15px",
              fontWeight: 700,
              color: "#047857",
            }}
          >
            gh1-to-gh2 · Studio Edition
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}

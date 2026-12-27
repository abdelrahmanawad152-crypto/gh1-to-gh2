"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <head>
        <title>Workspace Recovery · GH1 → GH2</title>
      </head>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "#F4F3EE",
          backgroundImage:
            "linear-gradient(to right, rgba(20,21,23,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,21,23,0.04) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          color: "#141517",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
          boxSizing: "border-box",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "480px",
            borderRadius: "28px",
            padding: "32px 28px",
            background: "rgba(248, 247, 243, 0.9)",
            border: "1px solid rgba(255, 255, 255, 0.85)",
            boxShadow:
              "0 0 0 1px rgba(20, 21, 23, 0.1), 0 18px 44px -18px rgba(20, 21, 23, 0.18)",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "64px",
              height: "64px",
              margin: "0 auto 16px",
              borderRadius: "9999px",
              background: "#FFFFFF",
              border: "1px solid rgba(5, 150, 105, 0.25)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true">
              <path
                d="M32 15.5c-.4-4 .6-7.5 3-10.5"
                fill="none"
                stroke="#064E3B"
                strokeWidth="3.6"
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
          </div>

          <div
            style={{
              display: "inline-block",
              fontSize: "11px",
              fontFamily: "ui-monospace, monospace",
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#047857",
              marginBottom: "8px",
            }}
          >
            GH1 → GH2 · Workspace Recovery
          </div>

          <h1
            style={{
              margin: "0 0 10px",
              fontSize: "24px",
              fontWeight: 600,
              letterSpacing: "-0.03em",
              lineHeight: 1.2,
            }}
          >
            Let&apos;s Reset the Canvas
          </h1>

          <p
            style={{
              margin: "0 0 22px",
              fontSize: "14px",
              lineHeight: 1.55,
              color: "#52555C",
            }}
          >
            Something unexpected interrupted the root layout. Reload the workspace below to pick up cleanly where you left off.
          </p>

          {error.digest && (
            <p
              style={{
                margin: "0 0 18px",
                fontSize: "11px",
                fontFamily: "ui-monospace, monospace",
                color: "#8A8D96",
              }}
            >
              Ref: {error.digest}
            </p>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              justifyContent: "center",
            }}
          >
            <button
              type="button"
              onClick={() => reset()}
              style={{
                cursor: "pointer",
                border: "none",
                borderRadius: "9999px",
                backgroundColor: "#059669",
                color: "#FFFFFF",
                padding: "10px 20px",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              Reload Workspace
            </button>

            <Link
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                borderRadius: "9999px",
                border: "1px solid rgba(20, 21, 23, 0.16)",
                backgroundColor: "#FFFFFF",
                color: "#141517",
                padding: "10px 18px",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Return to GH1 → GH2
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}

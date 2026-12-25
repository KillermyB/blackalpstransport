import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Même signe que app/icon.svg, sans coins arrondis : iOS les ajoute. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0d0f" }}>
        <svg width="180" height="180" viewBox="0 0 64 64" fill="none">
          <path d="M11 45 23 29.5l7.5 9.5L42 20.5 53 45" stroke="#f3f5f5" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}

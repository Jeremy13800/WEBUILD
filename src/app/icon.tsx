import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

/** Favicon : le symbole de l'assemblage (voir components/brand/mark.tsx). */
export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f5f4f0", padding: 4 }}>
        <svg width="56" height="56" viewBox="0 0 100 100">
          <path d="M0 0H100V20L50 32V48L0 60Z" fill="#141414" />
          <path d="M0 69L50 57V41L100 29V100H0Z" fill="#141414" />
          <rect x="33" y="27.5" width="34" height="34" fill="#d4f542" stroke="#f5f4f0" strokeWidth="7" />
        </svg>
      </div>
    ),
    size,
  );
}

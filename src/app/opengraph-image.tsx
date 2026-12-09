import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";
import { MARK_PIECES } from "@/components/brand/mark";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${brand.name} — ${brand.promise}`;

/** Image de partage par défaut, aux couleurs de l'assemblage. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#141414",
          color: "#f5f4f0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 34 }}>
          <svg width="76" height="76" viewBox="0 0 100 100">
            {MARK_PIECES.map((d) => (
              <path key={d} d={d} fill="#f5f4f0" />
            ))}
            <rect x="35" y="29.5" width="30" height="30" fill="#d4f542" stroke="#141414" strokeWidth="6" />
          </svg>
          {brand.name}
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, lineHeight: 1.02, letterSpacing: -3 }}>
          {brand.headline.map((line) => (
            <div key={line} style={{ display: "flex" }}>
              {line}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 36 }}>
          <div style={{ width: 44, height: 44, background: "#d4f542" }} />
          {brand.promise}
        </div>
      </div>
    ),
    size,
  );
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { RIDGE_LINE } from "@/components/ui/ridge";

export const alt = "Black Alps Transport, chauffeur privé en Valais";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  // Archivo étirée (licence OFL), figée en TTF : next/og ne lit pas le woff2.
  const archivo = await readFile(join(process.cwd(), "app/fonts/archivo-og.ttf"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0b0d0f", color: "#f3f5f5", fontFamily: "Archivo" }}>
        <div style={{ position: "absolute", left: 72, top: 68, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.08, letterSpacing: "-0.025em" }}>Chauffeur privé</div>
          <div style={{ fontSize: 76, lineHeight: 1.08, letterSpacing: "-0.025em" }}>en Valais</div>
        </div>
        <svg width="1200" height="430" viewBox="0 0 1200 430" fill="none" style={{ position: "absolute", left: 0, top: 200 }}>
          <path d={`${RIDGE_LINE} L1200,430 L0,430 Z`} transform="translate(0 60)" fill="#14181b" />
          <path d={RIDGE_LINE} transform="translate(0 60)" stroke="#f3f5f5" strokeWidth="3" strokeLinejoin="round" />
        </svg>
        <div style={{ position: "absolute", left: 72, right: 72, bottom: 60, display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 32 }}>
          <div>Black Alps Transport</div>
          <div style={{ color: "#a7b0b5", fontSize: 26 }}>blackalpstransport.com</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Archivo", data: archivo, style: "normal", weight: 400 }] },
  );
}

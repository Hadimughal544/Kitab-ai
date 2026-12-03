import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = SITE.title;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const { teal, paper, ink } = SITE.colors;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 96, background: paper, color: ink }}>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <svg width="120" height="120" viewBox="0 0 32 32" fill="none">
            <path d="M3 7.5C8 6 12 6.5 16 9v16c-4-2.5-8-3-13-1.5z" stroke={teal} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M29 7.5C24 6 20 6.5 16 9v16c4-2.5 8-3 13-1.5z" stroke={teal} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M21 5.5V15l2-1.8 2 1.8V5.5z" fill={teal} />
          </svg>
          <div style={{ fontSize: 88, fontWeight: 700, letterSpacing: -2 }}>Kitab AI</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 52, lineHeight: 1.2, maxWidth: 900 }}>Answers from your own textbook, with the page to prove it.</div>
        <div style={{ marginTop: 36, fontSize: 30, color: teal }}>Punjab · Federal · Sindh · KPK · Balochistan · AKU-EB</div>
      </div>
    ),
    size,
  );
}

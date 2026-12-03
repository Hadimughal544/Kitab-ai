import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const { teal, paper } = SITE.colors;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: teal }}>
        <svg width="120" height="120" viewBox="0 0 32 32" fill="none">
          <path d="M3 7.5C8 6 12 6.5 16 9v16c-4-2.5-8-3-13-1.5z" stroke={paper} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M29 7.5C24 6 20 6.5 16 9v16c4-2.5 8-3 13-1.5z" stroke={paper} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M21 5.5V15l2-1.8 2 1.8V5.5z" fill={paper} />
        </svg>
      </div>
    ),
    size,
  );
}

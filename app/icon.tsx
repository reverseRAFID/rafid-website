import { ImageResponse } from "next/og";
import cv from "@/content/cv.json";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/**
 * Browser-tab icon, generated from the CV rather than shipped as a binary, so
 * it follows the name in cv.json instead of going stale.
 *
 * Replaces the create-next-app favicon, which was the Next.js logo.
 */
export default function Icon() {
  // Last two words: "MD. Rafid Khan" -> "RK", rather than "MRK" from every word.
  const words = cv.profile.name.trim().split(/\s+/).filter(Boolean);
  const initials =
    words
      .slice(-2)
      .map((word) => word.replace(/[^A-Za-z]/g, "").charAt(0))
      .filter(Boolean)
      .join("")
      .toUpperCase() || "CV";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          // The site's link blue, so the tab matches the page.
          background: "#1772d0",
          color: "#ffffff",
          fontSize: initials.length > 2 ? 13 : 16,
          fontWeight: 700,
          letterSpacing: -0.5,
          borderRadius: 6,
        }}
      >
        {initials}
      </div>
    ),
    size
  );
}

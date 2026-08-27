import type { Metadata } from "next";
import { Lato } from "next/font/google";
import "./globals.css";
import { loadCV } from "@/lib/cv";
import { markupToPlain } from "@/lib/markup";

const lato = Lato({
  variable: "--font-lato",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const cv = await loadCV();
  const name = markupToPlain(cv.profile.name);
  const tagline = markupToPlain(cv.profile.tagline);
  const summary = cv.sections.find((section) => section.kind === "text");

  return {
    title: `${name} — CV`,
    description: summary
      ? markupToPlain(summary.body).slice(0, 200)
      : tagline,
    openGraph: {
      title: `${name} — CV`,
      description: tagline,
      type: "profile",
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${lato.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

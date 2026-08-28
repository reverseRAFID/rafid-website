import "server-only";

import { PDF_PUBLIC_PATH, pdfAvailable } from "./assets";

export interface DownloadItem {
  href: string;
  label: string;
  meta: string;
  description: string;
  primary?: boolean;
}

export interface DownloadSet {
  featured?: string | null;
  items: DownloadItem[];
}

/**
 * The formats on offer. PDFs only appear once compiled — before the first CI
 * run they do not exist and would 404. The .tex sources are generated per
 * request, so they are always available.
 */
export function buildDownloads(): DownloadSet {
  const items: DownloadItem[] = [];

  if (pdfAvailable()) {
    items.push({
      href: PDF_PUBLIC_PATH,
      label: "CV",
      meta: "PDF",
      description:
        "Single-column and machine-readable, for applicant tracking systems and general use.",
      primary: true,
    });
  }

  items.push({
    href: "/europass.xml",
    label: "Europass XML",
    meta: "schema v3.0",
    description:
      "The published Cedefop SkillsPassport schema, validated against the official XSD.",
  });

  items.push({
    href: "/europass-profile.xml",
    label: "Europass profile import",
    meta: ".xml",
    description:
      "Upload at europass.europa.eu to fill the profile, then download the CV from there.",
  });

  items.push({
    href: "/cv.tex",
    label: "LaTeX source",
    meta: ".tex",
    description:
      "LaTeX for the ATS version, if you would rather compile it yourself.",
  });

  return {
    featured: pdfAvailable() ? PDF_PUBLIC_PATH : null,
    items,
  };
}

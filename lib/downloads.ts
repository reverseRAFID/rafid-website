import "server-only";

import {
  EUROPASS_PDF_PUBLIC_PATH,
  PDF_PUBLIC_PATH,
  europassPdfAvailable,
  pdfAvailable,
} from "./assets";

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

  if (europassPdfAvailable()) {
    items.push({
      href: EUROPASS_PDF_PUBLIC_PATH,
      label: "Europass CV",
      meta: "PDF + XML",
      description:
        "The EU standard layout, with the importable Europass XML embedded inside it.",
    });
  }

  items.push({
    href: "/europass.xml",
    label: "Europass XML",
    meta: ".xml",
    description:
      "Import this at europass.europa.eu to fill your profile automatically.",
  });

  items.push({
    href: "/cv.tex",
    label: "LaTeX source",
    meta: ".tex",
    description:
      "LaTeX for the ATS version, if you would rather compile it yourself.",
  });

  items.push({
    href: "/europass.tex",
    label: "Europass source",
    meta: ".tex",
    description: "LaTeX for the Europass version, using the europasscv class.",
  });

  return {
    featured: pdfAvailable() ? PDF_PUBLIC_PATH : null,
    items,
  };
}

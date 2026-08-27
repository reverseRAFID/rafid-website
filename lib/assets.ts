import "server-only";

import { existsSync } from "node:fs";
import { join } from "node:path";

/** Compiled CVs, served straight from /public. */
export const PDF_FILENAME = "main_reordered.pdf";
export const PDF_PUBLIC_PATH = `/${PDF_FILENAME}`;

export const EUROPASS_PDF_FILENAME = "europass.pdf";
export const EUROPASS_PDF_PUBLIC_PATH = `/${EUROPASS_PDF_FILENAME}`;

/**
 * Checked so a download button only appears once its file actually exists —
 * before the first CI run, or on a fork without the workflow, linking to it
 * would hand visitors a 404.
 */
function publicFileExists(filename: string): boolean {
  try {
    return existsSync(join(process.cwd(), "public", filename));
  } catch {
    return false;
  }
}

export function pdfAvailable(): boolean {
  return publicFileExists(PDF_FILENAME);
}

export function europassPdfAvailable(): boolean {
  return publicFileExists(EUROPASS_PDF_FILENAME);
}

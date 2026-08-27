import "server-only";

import { existsSync } from "node:fs";
import { join } from "node:path";

/** Where the CI workflow drops the compiled CV, served straight from /public. */
export const PDF_FILENAME = "main_reordered.pdf";
export const PDF_PUBLIC_PATH = `/${PDF_FILENAME}`;

/**
 * Checked so the PDF button only appears once a PDF actually exists — before
 * the first CI run, or on a fork without the workflow, linking to it would
 * hand visitors a 404.
 */
export function pdfAvailable(): boolean {
  try {
    return existsSync(join(process.cwd(), "public", PDF_FILENAME));
  } catch {
    return false;
  }
}

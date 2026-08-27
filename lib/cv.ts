import "server-only";

import bundled from "@/content/cv.json";
import type { CV } from "./cv-types";

/**
 * Loads the CV.
 *
 * The bundled import is what ships to production — it is part of the build
 * output, so it always resolves on Vercel where arbitrary file reads are not
 * guaranteed to be traced into the serverless function.
 *
 * In development we prefer the file on disk so a save from the editor is
 * visible on the next request without waiting for the dev server to notice the
 * write and recompile.
 */
export async function loadCV(): Promise<CV> {
  if (process.env.NODE_ENV === "development") {
    try {
      const { readFile } = await import("node:fs/promises");
      const { join } = await import("node:path");
      const raw = await readFile(join(process.cwd(), "content", "cv.json"), "utf8");
      return JSON.parse(raw) as CV;
    } catch {
      // Fall back to the bundled copy if the file is missing or mid-write.
    }
  }
  return bundled as unknown as CV;
}

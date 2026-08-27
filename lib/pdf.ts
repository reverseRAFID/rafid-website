import "server-only";

import { PDF_FILENAME } from "./assets";

/**
 * Compiles the CV to PDF with a local LaTeX toolchain.
 *
 * Only ever succeeds where a TeX distribution exists — that means local
 * development, not Vercel. On the deployed site the PDF is produced by
 * .github/workflows/build-cv.yml instead and committed to public/. Both paths
 * run the same pdflatex over the same generated .tex, so they agree.
 *
 * A failure here is never fatal: the CV data is already saved by the time this
 * runs, so a missing toolchain just leaves the previous PDF in place.
 */
export async function compilePdf(tex: string): Promise<{ ok: boolean; detail: string }> {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { mkdtemp, writeFile, readFile, rm, mkdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");

  const run = promisify(execFile);

  try {
    await run("pdflatex", ["--version"]);
  } catch {
    return { ok: false, detail: "no local pdflatex; PDF left unchanged" };
  }

  const work = await mkdtemp(join(tmpdir(), "cv-pdf-"));
  try {
    const source = join(work, "cv.tex");
    await writeFile(source, tex, "utf8");

    // Twice: \pageref{LastPage} in the footer needs a second pass to resolve.
    for (let pass = 0; pass < 2; pass++) {
      await run(
        "pdflatex",
        ["-interaction=nonstopmode", "-halt-on-error", "-output-directory", work, source],
        { cwd: work, timeout: 60_000, maxBuffer: 10 * 1024 * 1024 }
      );
    }

    const pdf = await readFile(join(work, "cv.pdf"));
    const publicDir = join(process.cwd(), "public");
    await mkdir(publicDir, { recursive: true });
    await writeFile(join(publicDir, PDF_FILENAME), pdf);

    return { ok: true, detail: `rebuilt ${PDF_FILENAME} (${Math.round(pdf.length / 1024)} KB)` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, detail: `PDF compile failed: ${message.slice(0, 200)}` };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

import "server-only";

import { EUROPASS_PDF_FILENAME, PDF_FILENAME } from "./assets";

export interface CompileResult {
  ok: boolean;
  detail: string;
}

/**
 * Compiles the CVs to PDF with a local LaTeX toolchain.
 *
 * Only succeeds where a TeX distribution exists — local development, not
 * Vercel. On the deployed site .github/workflows/build-cv.yml produces these
 * instead, running the same pdflatex over the same generated .tex.
 *
 * Failures are never fatal: the CV data is already saved by the time this runs,
 * so a missing toolchain just leaves the previous PDFs in place.
 */
export async function compilePdfs(
  documents: { tex: string; output: string }[]
): Promise<CompileResult> {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { mkdtemp, writeFile, readFile, rm, mkdir } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { tmpdir } = await import("node:os");

  const run = promisify(execFile);

  try {
    await run("pdflatex", ["--version"]);
  } catch {
    return { ok: false, detail: "no local pdflatex, PDFs left unchanged" };
  }

  const root = process.cwd();
  const work = await mkdtemp(join(tmpdir(), "cv-pdf-"));
  const built: string[] = [];
  const failed: string[] = [];

  try {
    for (const doc of documents) {
      const stem = doc.output.replace(/\.pdf$/, "");
      const source = join(work, `${stem}.tex`);
      await writeFile(source, doc.tex, "utf8");

      try {
        // cwd is the project root, not the temp dir, so \includegraphics paths
        // like public/profile.jpg resolve. Output still goes to the temp dir.
        // Twice: \pageref{LastPage} in the footer needs a second pass.
        for (let pass = 0; pass < 2; pass++) {
          await run(
            "pdflatex",
            [
              "-interaction=nonstopmode",
              "-halt-on-error",
              "-output-directory",
              work,
              source,
            ],
            { cwd: root, timeout: 90_000, maxBuffer: 10 * 1024 * 1024 }
          );
        }

        const pdf = await readFile(join(work, `${stem}.pdf`));
        await mkdir(join(root, "public"), { recursive: true });
        await writeFile(join(root, "public", doc.output), pdf);
        built.push(doc.output);
      } catch {
        // One document failing must not stop the others.
        failed.push(doc.output);
      }
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }

  if (built.length === 0) {
    return { ok: false, detail: `PDF compile failed: ${failed.join(", ")}` };
  }

  const detail =
    `rebuilt ${built.join(" and ")}` +
    (failed.length > 0 ? ` (failed: ${failed.join(", ")})` : "");
  return { ok: failed.length === 0, detail };
}

export const PDF_TARGETS = {
  ats: PDF_FILENAME,
  europass: EUROPASS_PDF_FILENAME,
} as const;

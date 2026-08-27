import { loadCV } from "@/lib/cv";
import { CV_EUROPASS_TEX_PATH, renderEuropassLatex } from "@/lib/store";

/**
 * Serves europass.tex, regenerated from the current cv.json on request so the
 * download always matches the live page.
 */
export async function GET() {
  const cv = await loadCV();

  return new Response(renderEuropassLatex(cv), {
    headers: {
      "Content-Type": "application/x-tex; charset=utf-8",
      "Content-Disposition": `attachment; filename="${CV_EUROPASS_TEX_PATH}"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

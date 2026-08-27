import { loadCV } from "@/lib/cv";
import { renderLatex } from "@/lib/store";
import { CV_TEX_PATH } from "@/lib/store";

/**
 * Serves main_reordered.tex, regenerated from the current cv.json on request
 * rather than read off disk, so the download always matches the live page.
 */
export async function GET() {
  const cv = await loadCV();

  return new Response(renderLatex(cv), {
    headers: {
      "Content-Type": "application/x-tex; charset=utf-8",
      "Content-Disposition": `attachment; filename="${CV_TEX_PATH}"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

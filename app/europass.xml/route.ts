import { loadCV } from "@/lib/cv";
import { CV_EUROPASS_XML_PATH, renderEuropassXml } from "@/lib/store";

/**
 * Serves the Europass XML — the format europass.europa.eu actually imports.
 * Regenerated from the current cv.json on request.
 */
export async function GET() {
  const cv = await loadCV();

  return new Response(renderEuropassXml(cv), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${CV_EUROPASS_XML_PATH}"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

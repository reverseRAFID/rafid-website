import { loadCV } from "@/lib/cv";
import { CV_EUROPASS_PROFILE_PATH, renderEuropassProfileXml } from "@/lib/store";

/**
 * The HR-XML Candidate document — the only XML europass.europa.eu accepts.
 * Kept separate from /europass.xml, which serves the published SkillsPassport
 * schema that the site no longer imports.
 */
export async function GET() {
  const cv = await loadCV();

  return new Response(renderEuropassProfileXml(cv), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${CV_EUROPASS_PROFILE_PATH}"`,
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

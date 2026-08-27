import { CVView } from "./_components/cv-view";
import { loadCV } from "@/lib/cv";
import { resolveTabs } from "@/lib/tabs";
import { PDF_PUBLIC_PATH, pdfAvailable } from "@/lib/assets";
import { SiteFooter } from "./_components/site-footer";

export default async function Home() {
  const cv = await loadCV();
  const tabs = resolveTabs(cv);

  return (
    <div className="wrap">
      <CVView
        cv={cv}
        tabs={tabs}
        activeSlug={tabs[0]?.slug ?? ""}
        downloads={{
          tex: "/cv.tex",
          pdf: pdfAvailable() ? PDF_PUBLIC_PATH : null,
        }}
      />
      <SiteFooter />
    </div>
  );
}

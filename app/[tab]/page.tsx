import { notFound } from "next/navigation";
import { CVView } from "../_components/cv-view";
import { SiteFooter } from "../_components/site-footer";
import { loadCV } from "@/lib/cv";
import { resolveTabs } from "@/lib/tabs";
import { PDF_PUBLIC_PATH, pdfAvailable } from "@/lib/assets";

/**
 * One page per navbar tab. Prerendered from cv.json so the tabs are real,
 * shareable URLs rather than client-side state. The first tab is served from
 * "/" by app/page.tsx and is skipped here to avoid two URLs for one page.
 */
export async function generateStaticParams() {
  const cv = await loadCV();
  return resolveTabs(cv)
    .slice(1)
    .map((tab) => ({ tab: tab.slug }));
}

export default async function TabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab: slug } = await params;
  const cv = await loadCV();
  const tabs = resolveTabs(cv);

  const active = tabs.find((tab) => tab.slug === slug);
  if (!active || tabs.indexOf(active) === 0) notFound();

  return (
    <div className="wrap">
      <CVView
        cv={cv}
        tabs={tabs}
        activeSlug={active.slug}
        downloads={{
          tex: "/cv.tex",
          pdf: pdfAvailable() ? PDF_PUBLIC_PATH : null,
        }}
      />
      <SiteFooter />
    </div>
  );
}

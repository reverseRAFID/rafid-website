import { notFound } from "next/navigation";
import { CVView } from "../_components/cv-view";
import { ThemeToggle } from "../_components/theme-toggle";
import { SiteFooter } from "../_components/site-footer";
import { loadCV } from "@/lib/cv";
import { resolveTabs } from "@/lib/tabs";
import { buildDownloads } from "@/lib/downloads";
import { DownloadFab } from "../_components/download-fab";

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
  const downloads = buildDownloads();

  const active = tabs.find((tab) => tab.slug === slug);
  if (!active || tabs.indexOf(active) === 0) notFound();

  return (
    <div className="wrap">
      <div className="topbar">
        <ThemeToggle />
      </div>
      <CVView
        cv={cv}
        tabs={tabs}
        activeSlug={active.slug}
        downloads={downloads}
      />
      <SiteFooter />
      <DownloadFab items={downloads.items} />
    </div>
  );
}

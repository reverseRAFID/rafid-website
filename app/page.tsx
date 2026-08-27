import { CVView } from "./_components/cv-view";
import { ThemeToggle } from "./_components/theme-toggle";
import { loadCV } from "@/lib/cv";
import { resolveTabs } from "@/lib/tabs";
import { buildDownloads } from "@/lib/downloads";
import { DownloadFab } from "./_components/download-fab";
import { SiteFooter } from "./_components/site-footer";

export default async function Home() {
  const cv = await loadCV();
  const tabs = resolveTabs(cv);
  const downloads = buildDownloads();

  return (
    <div className="wrap">
      <div className="topbar">
        <ThemeToggle />
      </div>
      <CVView
        cv={cv}
        tabs={tabs}
        activeSlug={tabs[0]?.slug ?? ""}
        downloads={downloads}
      />
      <SiteFooter />
      <DownloadFab items={downloads.items} />
    </div>
  );
}

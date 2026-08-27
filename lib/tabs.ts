import type { CV, CVSection, TextSection } from "./cv-types";

export interface ResolvedTab {
  /** Display name, as written in cv.json. */
  name: string;
  /** URL segment. The first tab also lives at "/". */
  slug: string;
  sections: CVSection[];
}

export function slugifyTab(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "tab"
  );
}

/** The section rendered as the header bio rather than as its own block. */
export function introSection(cv: CV): TextSection | undefined {
  return cv.sections.find(
    (section): section is TextSection =>
      section.kind === "text" && section.useAsIntro === true && !section.hidden
  );
}

/**
 * Groups visible sections into navbar tabs.
 *
 * Order comes from cv.tabs, not from section order — section order belongs to
 * the LaTeX. Any tab naming no visible section is dropped so the navbar can
 * never link to an empty page; any section naming an unlisted tab is appended
 * rather than silently lost.
 */
export function resolveTabs(cv: CV): ResolvedTab[] {
  const intro = introSection(cv);
  const visible = cv.sections.filter(
    (section) => !section.hidden && section !== intro
  );

  const grouped = new Map<string, CVSection[]>();
  const fallback: string[] = [];

  for (const section of visible) {
    const name = section.tab?.trim();
    if (!name) continue;
    if (!grouped.has(name)) {
      grouped.set(name, []);
      fallback.push(name);
    }
    grouped.get(name)!.push(section);
  }

  const untabbed = visible.filter((section) => !section.tab?.trim());

  // No section opted into a tab: one page, no navbar.
  if (grouped.size === 0) {
    return untabbed.length > 0
      ? [{ name: "", slug: "", sections: untabbed }]
      : [];
  }

  const ordered = [
    ...cv.tabs.filter((name) => grouped.has(name)),
    ...fallback.filter((name) => !cv.tabs.includes(name)),
  ];

  const tabs = ordered.map((name) => ({
    name,
    slug: slugifyTab(name),
    sections: grouped.get(name)!,
  }));

  // Sections with no tab ride along on the first one rather than disappearing.
  if (untabbed.length > 0 && tabs.length > 0) {
    tabs[0] = { ...tabs[0], sections: [...untabbed, ...tabs[0].sections] };
  }

  return tabs;
}

export function findTab(cv: CV, slug: string): ResolvedTab | undefined {
  return resolveTabs(cv).find((tab) => tab.slug === slug);
}

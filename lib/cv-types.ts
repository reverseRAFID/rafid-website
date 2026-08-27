/**
 * The shape of content/cv.json — the single source of truth for both the
 * website and main_reordered.tex.
 *
 * Free-text fields (summary body, entry highlights, skill values, section
 * intros) accept a deliberately tiny markup dialect so the same string can be
 * rendered to HTML and to LaTeX:
 *
 *   **bold**          -> <strong>   /  \textbf{}
 *   *italic*          -> <em>       /  \textit{}
 *   [label](https://) -> <a>        /  \href{}{}
 *
 * Everything else is treated as literal text and escaped for whichever target
 * it is being rendered into. See lib/markup.ts.
 */

export interface CVLink {
  label: string;
  url: string;
}

export interface CVProfile {
  /** Shown as the big header name, and used for the PDF metadata + footer. */
  name: string;
  /** One-line subtitle under the name. */
  tagline: string;
  location: string;
  email: string;
  /** Display form, e.g. "+880 1783 311941". */
  phone: string;
  /** Dial form for the tel: link, e.g. "+880-1783-311941". */
  phoneHref: string;
  github: string;
  githubUrl: string;
  /**
   * Path under /public, e.g. "/profile.jpg". Empty string renders the
   * centered, text-only header instead of the two-column photo header.
   */
  photo: string;
}

export interface CVEntry {
  id: string;
  title: string;
  subtitle?: string;
  /** Right-hand column, rendered italic — usually a date range. */
  date?: string;
  /** Second right-hand line, e.g. "CGPA 2.88". */
  note?: string;
  /** Rendered under the title, e.g. a repo or press link. */
  link?: CVLink;
  highlights: string[];
  /**
   * Thumbnail for the left column, jonbarron's publication-row style. Path
   * under /public. Website only.
   */
  image?: string;
  /** Pale-yellow row highlight for standout work. Website only. */
  featured?: boolean;
}

export interface CVSkillGroup {
  id: string;
  label: string;
  value: string;
}

export interface CVReference {
  id: string;
  name: string;
  affiliation: string;
  email: string;
  phone: string;
}

interface SectionBase {
  id: string;
  title: string;
  /** Hide from both the site and the .tex without deleting the content. */
  hidden?: boolean;
  /**
   * Which navbar tab this section appears under on the website. Sections
   * sharing a value are grouped; tab order follows first appearance. Website
   * only — the .tex always emits every visible section in order.
   */
  tab?: string;
  /**
   * Which block of the Europass CV this section feeds. Europass has a fixed
   * set of headings, so several sections usually collapse into one block.
   * Omitted means the section is left out of the Europass export.
   */
  europass?: EuropassBlock;
}

/** The fixed Europass CV headings, in the order Europass prints them. */
export type EuropassBlock =
  | "about"
  | "work"
  | "education"
  | "skills"
  | "additional";

export interface TextSection extends SectionBase {
  kind: "text";
  body: string;
  /**
   * When true the website renders this text as the header bio (jonbarron
   * style) rather than as its own section, while the .tex still emits it as a
   * normal \\section. Keeps one copy of the prose instead of two that drift.
   */
  useAsIntro?: boolean;
}

export interface EntriesSection extends SectionBase {
  kind: "entries";
  /**
   * How the title/subtitle pair is set in LaTeX:
   *   "para"  -> blank line between them (Education, Experience, Leadership)
   *   "break" -> \\ between them (Competitions, Certificates, Projects)
   * Mirrors the original main_reordered.tex so regeneration is faithful.
   */
  style: "para" | "break";
  entries: CVEntry[];
}

export interface SkillsSection extends SectionBase {
  kind: "skills";
  groups: CVSkillGroup[];
}

export interface ReferencesSection extends SectionBase {
  kind: "references";
  people: CVReference[];
}

export type CVSection =
  | TextSection
  | EntriesSection
  | SkillsSection
  | ReferencesSection;

export interface CV {
  profile: CVProfile;
  /**
   * Navbar tab order. Deliberately separate from section order, because
   * section order drives main_reordered.tex and the CV's own sequence is not
   * the order the website wants to lead with.
   *
   * Tabs listed here but used by no visible section are dropped; sections with
   * a tab not listed here are appended in the order they appear.
   */
  tabs: string[];
  sections: CVSection[];
}

import Image from "next/image";
import { Markup } from "./markup";
import type {
  CV,
  CVEntry,
  CVSection,
  EntriesSection,
  ReferencesSection,
  SkillsSection,
  TextSection,
} from "@/lib/cv-types";
import type { ResolvedTab } from "@/lib/tabs";

export interface Downloads {
  tex: string;
  pdf?: string | null;
}

/**
 * The public page, following jonbarron.github.io: a persistent two-column
 * masthead (name and bio left, circular portrait right, slash-separated link
 * row), then publication-style rows with a thumbnail column on the left.
 */
export function CVView({
  cv,
  tabs,
  activeSlug,
  downloads,
  onTabSelect,
}: {
  cv: CV;
  tabs: ResolvedTab[];
  activeSlug: string;
  downloads?: Downloads;
  /**
   * Supplied by the editor's preview pane. Without it the tab bar renders real
   * links; with it, buttons — otherwise clicking a tab inside the editor would
   * navigate away and discard unsaved edits.
   */
  onTabSelect?: (slug: string) => void;
}) {
  const intro = cv.sections.find(
    (section): section is TextSection =>
      section.kind === "text" && section.useAsIntro === true && !section.hidden
  );
  const active = tabs.find((tab) => tab.slug === activeSlug) ?? tabs[0];

  return (
    <>
      <Masthead cv={cv} intro={intro} downloads={downloads} />
      <TabBar
        tabs={tabs}
        activeSlug={active?.slug ?? ""}
        onSelect={onTabSelect}
      />
      {active?.sections.map((section) => (
        <Section key={section.id} section={section} />
      ))}
    </>
  );
}

function Masthead({
  cv,
  intro,
  downloads,
}: {
  cv: CV;
  intro?: TextSection;
  downloads?: Downloads;
}) {
  const { profile } = cv;
  const hasPhoto = Boolean(profile.photo);

  const links: { key: string; label: string; href?: string }[] = [];
  if (profile.location) links.push({ key: "location", label: profile.location });
  if (profile.email) {
    links.push({ key: "email", label: "Email", href: `mailto:${profile.email}` });
  }
  if (profile.phone) {
    links.push({
      key: "phone",
      label: "Phone",
      href: `tel:${profile.phoneHref || profile.phone}`,
    });
  }
  if (profile.github) {
    links.push({ key: "github", label: "Github", href: profile.githubUrl });
  }
  if (downloads?.pdf) {
    links.push({ key: "pdf", label: "CV", href: downloads.pdf });
  }
  if (downloads?.tex) {
    links.push({ key: "tex", label: "LaTeX", href: downloads.tex });
  }

  return (
    <header className="masthead" data-has-photo={hasPhoto}>
      <div className="masthead-text">
        <h1 className="name">
          <Markup text={profile.name} />
        </h1>
        {profile.tagline && (
          <p className="tagline">
            <Markup text={profile.tagline} />
          </p>
        )}

        {intro && (
          <p className="bio">
            <Markup text={intro.body} />
          </p>
        )}

        <p className="linkrow">
          {links.map((link, index) => (
            <span key={link.key}>
              {index > 0 && <span className="linkrow-sep"> / </span>}
              {link.href ? (
                <a
                  href={link.href}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    link.href.startsWith("http") ? "noopener noreferrer" : undefined
                  }
                >
                  {link.label}
                </a>
              ) : (
                link.label
              )}
            </span>
          ))}
        </p>
      </div>

      {hasPhoto && <Portrait src={profile.photo} alt={profile.name} />}
    </header>
  );
}

/**
 * next/image only accepts remote hosts listed in next.config and throws at
 * render time otherwise. The photo field is free text, so a pasted external URL
 * would take the page down — plain <img> for those, optimised path for /public.
 */
function Portrait({ src, alt }: { src: string; alt: string }) {
  if (src.startsWith("/")) {
    return (
      <Image
        className="portrait"
        src={src}
        alt={alt}
        width={200}
        height={200}
        priority
      />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="portrait" src={src} alt={alt} width={200} height={200} />;
}

function TabBar({
  tabs,
  activeSlug,
  onSelect,
}: {
  tabs: ResolvedTab[];
  activeSlug: string;
  onSelect?: (slug: string) => void;
}) {
  if (tabs.length < 2) return null;

  return (
    <nav className="tabbar" aria-label="Sections">
      {tabs.map((tab, index) =>
        onSelect ? (
          <button
            key={tab.slug}
            type="button"
            className={`tabbar-tab${tab.slug === activeSlug ? " is-active" : ""}`}
            onClick={() => onSelect(tab.slug)}
          >
            {tab.name}
          </button>
        ) : (
          <a
            key={tab.slug}
            className={`tabbar-tab${tab.slug === activeSlug ? " is-active" : ""}`}
            href={index === 0 ? "/" : `/${tab.slug}`}
            aria-current={tab.slug === activeSlug ? "page" : undefined}
          >
            {tab.name}
          </a>
        )
      )}
    </nav>
  );
}

function Section({ section }: { section: CVSection }) {
  return (
    <section className="section" id={section.id}>
      <h2 className="section-title">
        <Markup text={section.title} />
      </h2>
      {section.kind === "text" && <TextBody section={section} />}
      {section.kind === "entries" && <Entries section={section} />}
      {section.kind === "skills" && <Skills section={section} />}
      {section.kind === "references" && <References section={section} />}
    </section>
  );
}

function TextBody({ section }: { section: TextSection }) {
  return (
    <p className="bio">
      <Markup text={section.body} />
    </p>
  );
}

function Entries({ section }: { section: EntriesSection }) {
  return (
    <div className="entries">
      {section.entries.map((entry) => (
        <Entry key={entry.id} entry={entry} />
      ))}
    </div>
  );
}

/** jonbarron's publication row: media/date cell left, everything else right. */
function Entry({ entry }: { entry: CVEntry }) {
  const hasAside = Boolean(entry.image || entry.date || entry.note);

  return (
    <article
      className={`entry${entry.featured ? " is-featured" : ""}${
        hasAside ? "" : " is-wide"
      }`}
    >
      {hasAside && (
        <div className="entry-aside">
          {entry.image ? (
            <Image
              className="entry-thumb"
              src={entry.image}
              alt=""
              width={160}
              height={110}
            />
          ) : (
            <div className="entry-meta">
              {entry.date && (
                <span>
                  <Markup text={entry.date} />
                </span>
              )}
              {entry.note && (
                <span className="entry-note">
                  <Markup text={entry.note} />
                </span>
              )}
            </div>
          )}
        </div>
      )}

      <div className="entry-main">
        <h3 className="entry-title">
          <Markup text={entry.title} />
        </h3>
        {entry.subtitle && (
          <p className="entry-subtitle">
            <Markup text={entry.subtitle} />
          </p>
        )}
        {/* With a thumbnail in the aside, the date still needs somewhere to go. */}
        {entry.image && (entry.date || entry.note) && (
          <p className="entry-inline-meta">
            {entry.date && <Markup text={entry.date} />}
            {entry.date && entry.note && " · "}
            {entry.note && <Markup text={entry.note} />}
          </p>
        )}
        {entry.link && (
          <p className="entry-link">
            <a href={entry.link.url} target="_blank" rel="noopener noreferrer">
              {entry.link.label}
            </a>
          </p>
        )}
        {entry.highlights.length > 0 && (
          <ul className="highlights">
            {entry.highlights.map((highlight, index) => (
              <li key={index}>
                <Markup text={highlight} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function Skills({ section }: { section: SkillsSection }) {
  return (
    <>
      {section.groups.map((group) => (
        <p className="skill-row" key={group.id}>
          <span className="skill-label">
            <Markup text={group.label} />:
          </span>{" "}
          <Markup text={group.value} />
        </p>
      ))}
    </>
  );
}

function References({ section }: { section: ReferencesSection }) {
  return (
    <>
      {section.people.map((person) => (
        <div className="reference" key={person.id}>
          <p className="reference-name">
            <Markup text={person.name} />
          </p>
          {person.affiliation && (
            <p className="reference-detail">
              <Markup text={person.affiliation} />
            </p>
          )}
          <p className="reference-contact">
            {person.email && <a href={`mailto:${person.email}`}>{person.email}</a>}
            {person.email && person.phone && " | "}
            {person.phone}
          </p>
        </div>
      ))}
    </>
  );
}

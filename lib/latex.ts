/**
 * Rebuilds main_reordered.tex from content/cv.json.
 *
 * The preamble is reproduced verbatim (see lib/latex-preamble.ts); only the
 * document body is generated, and it emits the same environments the original
 * hand-written file used — twocolentry/onecolentry/highlights — so the output
 * compiles with the same package set and looks unchanged.
 */

import { preamble } from "./latex-preamble";
import { escapeLatex, escapeLatexUrl, markupToLatex } from "./markup";
import type {
  CV,
  CVEntry,
  EntriesSection,
  ReferencesSection,
  SkillsSection,
  TextSection,
} from "./cv-types";

const CONTACT_SEPARATOR = `%
        \\kern 0.2 cm%
        \\AND%
        \\kern 0.2 cm%
        `;

export function generateLatex(cv: CV): string {
  const name = markupToLatex(cv.profile.name);
  const visible = cv.sections.filter((section) => !section.hidden);

  const body = visible
    .map((section) => {
      switch (section.kind) {
        case "text":
          return textSection(section);
        case "entries":
          return entriesSection(section);
        case "skills":
          return skillsSection(section);
        case "references":
          return referencesSection(section);
      }
    })
    .join("\n");

  return `${preamble(name)}${String.raw`\begin{document}
    \newcommand{\AND}{\unskip
        \cleaders\copy\ANDbox\hskip\wd\ANDbox
        \ignorespaces
    }
    \newsavebox\ANDbox
    \sbox\ANDbox{}

    \placelastupdatedtext
    \begin{header}
        \textbf{\fontsize{20 pt}{20 pt}\selectfont ${name}}

        \vspace{0.1 cm}

        \textbf{\fontsize{9pt}{9pt} ${markupToLatex(cv.profile.tagline)}}

        \normalsize
        ${contactLine(cv)}
    \end{header}

`}${body}
\\end{document}
`;
}

function contactLine(cv: CV): string {
  const { location, email, phone, phoneHref, github, githubUrl } = cv.profile;
  const items: string[] = [];

  if (location) {
    items.push(
      String.raw`\mbox{\color{black}{\footnotesize\faMapMarker*}\hspace*{0.13cm}${escapeLatex(location)}}`
    );
  }
  if (email) {
    items.push(
      String.raw`\mbox{\hrefWithoutArrow{mailto:${escapeLatexUrl(email)}}{\color{black}{\footnotesize\faEnvelope[regular]}\hspace*{0.13cm}${escapeLatex(email)}}}`
    );
  }
  if (phone) {
    items.push(
      String.raw`\mbox{\hrefWithoutArrow{tel:${escapeLatexUrl(phoneHref || phone)}}{\color{black}{\footnotesize\faPhone*}\hspace*{0.13cm}${escapeLatex(phone)}}}`
    );
  }
  if (github) {
    items.push(
      String.raw`\mbox{\hrefWithoutArrow{${escapeLatexUrl(githubUrl)}}{\color{black}{\footnotesize\faGithub}\hspace*{0.13cm}${escapeLatex(github)}}}`
    );
  }

  return items.join(CONTACT_SEPARATOR) + "%";
}

function sectionHeading(title: string): string {
  return `    \\section{${markupToLatex(title)}}\n`;
}

function textSection(section: TextSection): string {
  return `${sectionHeading(section.title)}        \\begin{onecolentry}
            \\vspace{0.2cm}
                ${markupToLatex(section.body)}
        \\end{onecolentry}
`;
}

function skillsSection(section: SkillsSection): string {
  const groups = section.groups
    .map(
      (group) => `        \\begin{onecolentry}
            \\textbf{${markupToLatex(group.label)}:} ${markupToLatex(group.value)}
        \\end{onecolentry}
`
    )
    .join("        \\vspace{0.05 cm}\n");

  return `${sectionHeading(section.title)}
        \\vspace{0.15cm}

${groups}`;
}

function entriesSection(section: EntriesSection): string {
  const entries = section.entries
    .map((entry) => renderEntry(entry, section.style))
    .join("        \\vspace{0.15 cm}\n\n");

  return `${sectionHeading(section.title)}
        \\vspace{0.2cm}

${entries}`;
}

function renderEntry(entry: CVEntry, style: EntriesSection["style"]): string {
  let out = `        \\begin{twocolentry}{${rightColumn(entry)}}
${headline(entry, style)}        \\end{twocolentry}
`;

  if (entry.highlights.length > 0) {
    const items = entry.highlights
      .map((highlight) => `                \\item ${markupToLatex(highlight)}\n`)
      .join("");

    out += `
        \\vspace{0.05 cm}
        \\begin{onecolentry}
            \\begin{highlights}
${items}            \\end{highlights}
        \\end{onecolentry}
`;
  }

  return out;
}

/** The right-hand (date) column of a twocolentry; empty braces when unused. */
function rightColumn(entry: CVEntry): string {
  if (!entry.date && !entry.note) return "";

  const date = entry.date ? `\\textit{${markupToLatex(entry.date)}}` : "";
  if (!entry.note) return `\n        ${date}`;

  return `\n        ${date}${date ? "\\\\\n        " : ""}${markupToLatex(entry.note)}`;
}

/**
 * Subtitles are emitted as-is so their markup controls emphasis: the CV
 * italicises a degree but not the city that follows it.
 *
 * "para" puts a blank line between title and subtitle (Education, Experience);
 * "break" uses \\ and is what the Projects/Competitions entries used.
 */
function headline(entry: CVEntry, style: EntriesSection["style"]): string {
  const title = `            \\textbf{${markupToLatex(entry.title)}}`;
  const parts: string[] = [];

  if (style === "para") {
    parts.push(title);
    if (entry.subtitle) {
      parts.push(`\n\n            ${markupToLatex(entry.subtitle)}`);
    }
    if (entry.link) {
      parts.push(
        `\n\n            \\href{${escapeLatexUrl(entry.link.url)}}{${escapeLatex(entry.link.label)}}`
      );
    }
  } else {
    const tail: string[] = [];
    if (entry.subtitle) {
      tail.push(`            ${markupToLatex(entry.subtitle)}`);
    }
    if (entry.link) {
      tail.push(
        `            \\href{${escapeLatexUrl(entry.link.url)}}{${escapeLatex(entry.link.label)}}`
      );
    }
    parts.push(tail.length > 0 ? `${title} \\\\` : title);
    if (tail.length > 0) parts.push("\n" + tail.join(" \\\\\n"));
  }

  return parts.join("") + "\n";
}

function referencesSection(section: ReferencesSection): string {
  const people = section.people
    .map((person) => {
      const lines = [`        \\textbf{${markupToLatex(person.name)}}`];
      if (person.affiliation) lines.push(`        ${markupToLatex(person.affiliation)}`);

      const contact: string[] = [];
      if (person.email) {
        contact.push(
          `\\href{mailto:${escapeLatexUrl(person.email)}}{${escapeLatex(person.email)}}`
        );
      }
      if (person.phone) contact.push(escapeLatex(person.phone));
      if (contact.length > 0) lines.push(`        ${contact.join(" | ")}`);

      return `    \\begin{onecolentry}
${lines.join("\\\\\n")}
    \\end{onecolentry}
`;
    })
    .join("\n    \\vspace{0.15 cm}\n\n");

  return `${sectionHeading(section.title)}
    \\vspace{0.2cm}

${people}`;
}

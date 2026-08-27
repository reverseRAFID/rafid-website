/**
 * Generates a Europass-format CV from the same content/cv.json that produces
 * the ATS CV, using the europasscv document class (the 2013 Europass layout).
 *
 * Europass has a fixed, closed set of headings, so this is not a restyling of
 * the other document — it is a remapping. Several CV sections collapse into one
 * Europass block, controlled per section by the `europass` field.
 */

import { escapeLatex, escapeLatexUrl, markupToLatex } from "./markup";
import type {
  CV,
  CVEntry,
  CVSection,
  EuropassBlock,
  EntriesSection,
  ReferencesSection,
  SkillsSection,
  TextSection,
} from "./cv-types";

/** Europass prints its headings in this order, whatever order the CV uses. */
const BLOCK_ORDER: EuropassBlock[] = [
  "about",
  "work",
  "education",
  "skills",
  "additional",
];

const BLOCK_HEADING: Record<EuropassBlock, string> = {
  about: "About me",
  work: "Work experience",
  education: "Education and training",
  skills: "Personal skills",
  additional: "Additional information",
};

export function generateEuropassLatex(cv: CV): string {
  const visible = cv.sections.filter((section) => !section.hidden);

  const body = BLOCK_ORDER.map((block) => {
    const sections = visible.filter((section) => section.europass === block);
    if (sections.length === 0) return "";
    return renderBlock(block, sections);
  })
    .filter(Boolean)
    .join("\n");

  return `${preamble(cv)}\\begin{document}
${personalInfo(cv)}
\\begin{europasscv}
\\ecvpersonalinfo

${body}\\end{europasscv}
\\end{document}
`;
}

function preamble(cv: CV): string {
  const name = markupToLatex(cv.profile.name);
  return `% Europass CV — generated from content/cv.json. Do not edit by hand.
% Companion to main_reordered.tex, which is the ATS-friendly version.
\\documentclass[english,a4paper,helvetica,narrow]{europasscv}

\\usepackage[utf8]{inputenc}
\\usepackage{hyperref}

% Attaches europass.xml inside the PDF, which is what makes this the
% "Adobe PDF + Europass XML" format europass.europa.eu can import. Guarded so
% the document still builds when the XML has not been generated yet.
\\usepackage{embedfile}
\\IfFileExists{europass.xml}{%
  \\embedfile[filespec={attachment.xml},mimetype={application/xml},%
              desc={Europass XML for import at europass.europa.eu}]%
             {europass.xml}%
}{}
\\hypersetup{
    pdftitle={${name} — Europass CV},
    pdfauthor={${name}},
    colorlinks=true,
    urlcolor=ecvsectioncolor,
    linkcolor=ecvsectioncolor
}

`;
}

function personalInfo(cv: CV): string {
  const { profile } = cv;
  const lines: string[] = [];

  lines.push(`\\ecvname{${markupToLatex(profile.name)}}`);
  lines.push(`\\ecvfootername{${markupToLatex(profile.name)}}`);

  if (profile.location) {
    lines.push(`\\ecvaddress{${escapeLatex(profile.location)}}`);
  }
  if (profile.phone) {
    lines.push(`\\ecvmobile{${escapeLatex(profile.phone)}}`);
  }
  // These take plain text: the class runs them through \processlinks itself,
  // and an \href here makes it fail with "doesn't match its definition".
  if (profile.email) {
    lines.push(`\\ecvemail{${escapeLatex(profile.email)}}`);
  }
  if (profile.githubUrl) {
    const shown = profile.githubUrl.replace(/^https?:\/\//, "");
    lines.push(`\\ecvgithubpage{${escapeLatex(shown)}}`);
  }

  // \IfFileExists rather than a build-time check, so this file stays pure and
  // still compiles wherever the photo happens not to be present.
  if (profile.photo.startsWith("/")) {
    const path = `public${profile.photo}`;
    lines.push(
      `\\IfFileExists{${path}}{\\ecvpicture[width=2.6cm]{${path}}}{}`
    );
  }

  return lines.join("\n");
}

function renderBlock(block: EuropassBlock, sections: CVSection[]): string {
  const heading = `\\ecvsection{${BLOCK_HEADING[block]}}\n`;

  // "Additional information" gathers several CV sections under one heading, so
  // each keeps its own name in the left column to stay readable.
  if (block === "additional") {
    return (
      heading +
      sections
        .map((section) => {
          const content = sectionContent(section);
          if (!content) return "";
          return `\\ecvitem{${markupToLatex(section.title)}}{${content}}\n`;
        })
        .filter(Boolean)
        .join("")
    );
  }

  return heading + sections.map(sectionItems).join("");
}

/** Block bodies where each entry gets its own dated row. */
function sectionItems(section: CVSection): string {
  switch (section.kind) {
    case "entries":
      return (section as EntriesSection).entries.map(entryItem).join("");
    case "skills":
      return (section as SkillsSection).groups
        .map(
          (group) =>
            `\\ecvitem{${markupToLatex(group.label)}}{${markupToLatex(group.value)}}\n`
        )
        .join("");
    case "text":
      return `\\ecvitem{}{${markupToLatex((section as TextSection).body)}}\n`;
    case "references":
      return (section as ReferencesSection).people
        .map(
          (person) =>
            `\\ecvitem{}{${referenceBody(person.name, person.affiliation, person.email, person.phone)}}\n`
        )
        .join("");
  }
}

function entryItem(entry: CVEntry): string {
  const left = entry.date ? markupToLatex(entry.date) : "";
  return `\\ecvitem{${left}}{${entryBody(entry)}}\n`;
}

function entryBody(entry: CVEntry): string {
  const parts: string[] = [`\\textbf{${markupToLatex(entry.title)}}`];

  if (entry.subtitle) parts.push(markupToLatex(entry.subtitle));
  if (entry.note) parts.push(markupToLatex(entry.note));
  if (entry.link) {
    parts.push(
      `\\href{${escapeLatexUrl(entry.link.url)}}{${escapeLatex(entry.link.label)}}`
    );
  }

  let body = parts.join("\\newline ");

  if (entry.highlights.length > 0) {
    const items = entry.highlights
      .map((highlight) => `\\item ${markupToLatex(highlight)}`)
      .join("\n");
    body += `\n\\begin{ecvitemize}\n${items}\n\\end{ecvitemize}`;
  }

  return body;
}

/** Inside "Additional information", a whole section becomes one cell. */
function sectionContent(section: CVSection): string {
  switch (section.kind) {
    case "entries": {
      const entries = (section as EntriesSection).entries;
      if (entries.length === 0) return "";
      return entries
        .map((entry) => {
          const date = entry.date ? ` (${markupToLatex(entry.date)})` : "";
          return `\\textbf{${markupToLatex(entry.title)}}${date}` + tail(entry);
        })
        .join("\\newline[0.2cm] ")
        .replace(/\\newline\[0\.2cm\] /g, "\n\n");
    }
    case "references": {
      const people = (section as ReferencesSection).people;
      if (people.length === 0) return "";
      return people
        .map((person) =>
          referenceBody(person.name, person.affiliation, person.email, person.phone)
        )
        .join("\n\n");
    }
    case "skills":
      return (section as SkillsSection).groups
        .map(
          (group) =>
            `\\textbf{${markupToLatex(group.label)}:} ${markupToLatex(group.value)}`
        )
        .join("\\newline ");
    case "text":
      return markupToLatex((section as TextSection).body);
  }
}

function tail(entry: CVEntry): string {
  const parts: string[] = [];
  if (entry.subtitle) parts.push(`\\newline ${markupToLatex(entry.subtitle)}`);
  if (entry.link) {
    parts.push(
      `\\newline \\href{${escapeLatexUrl(entry.link.url)}}{${escapeLatex(entry.link.label)}}`
    );
  }
  if (entry.highlights.length > 0) {
    const items = entry.highlights
      .map((highlight) => `\\item ${markupToLatex(highlight)}`)
      .join("\n");
    parts.push(`\n\\begin{ecvitemize}\n${items}\n\\end{ecvitemize}`);
  }
  return parts.join("");
}

function referenceBody(
  name: string,
  affiliation: string,
  email: string,
  phone: string
): string {
  const parts = [`\\textbf{${markupToLatex(name)}}`];
  if (affiliation) parts.push(markupToLatex(affiliation));

  const contact: string[] = [];
  if (email) {
    contact.push(`\\href{mailto:${escapeLatexUrl(email)}}{${escapeLatex(email)}}`);
  }
  if (phone) contact.push(escapeLatex(phone));
  if (contact.length > 0) parts.push(contact.join(" | "));

  return parts.join("\\newline ");
}

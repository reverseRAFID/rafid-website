/**
 * Generates Europass XML in the published Cedefop SkillsPassport schema (V3.0).
 *
 * This is the format documented at
 * https://interoperable-europe.ec.europa.eu/collection/employment-and-working-conditions/solution/europass-xml-schema-v30
 * and validated here against the official XSDs in reference/europass-xsd/.
 *
 * NOTE: europass.europa.eu no longer imports this format — it answers HTTP 410
 * "old format ... not supported anymore", including for Europass's own
 * published sample file. Use lib/europass-candidate.ts for that. This exists
 * for the many third-party CV tools and parsers that still read the documented
 * schema.
 */

import { markupToPlain } from "./markup";
import type {
  CV,
  CVEntry,
  EntriesSection,
  ReferencesSection,
  SkillsSection,
  TextSection,
} from "./cv-types";

const NAMESPACE = "http://europass.cedefop.europa.eu/Europass";
const SCHEMA_LOCATION = `${NAMESPACE} http://europass.cedefop.europa.eu/xml/EuropassSchema_V3.0.xsd`;
const XSD_VERSION = "V3.0";

const COUNTRY_CODES: Record<string, string> = {
  bangladesh: "BD",
  "united states": "US",
  usa: "US",
  "united kingdom": "GB",
  germany: "DE",
  netherlands: "NL",
  france: "FR",
  italy: "IT",
  spain: "ES",
  poland: "PL",
  japan: "JP",
  india: "IN",
  canada: "CA",
  australia: "AU",
};

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
  apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7,
  aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10,
  nov: 11, november: 11, dec: 12, december: 12,
};

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function plain(text: string): string {
  return esc(markupToPlain(text).trim());
}

interface PartialDate {
  year: number;
  month?: number;
}

function parsePartialDate(text: string): PartialDate | null {
  const value = text.trim();

  const monthYear = value.match(/^([A-Za-z]+)\.?\s+(\d{4})$/);
  if (monthYear) {
    const month = MONTHS[monthYear[1].toLowerCase()];
    if (month) return { year: Number(monthYear[2]), month };
  }

  const yearOnly = value.match(/^(\d{4})$/);
  if (yearOnly) return { year: Number(yearOnly[1]) };

  return null;
}

function splitRange(text: string): [string, string | null] {
  const parts = text.split(/\s*[–—]\s*|\s+-\s+/);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(" ")];
  return [text, null];
}

/**
 * The year attribute is xsd:gYear and month is xsd:gMonth, which is written
 * "--MM" rather than "MM". Getting that wrong fails schema validation outright.
 */
function dateAttrs(date: PartialDate): string {
  const month = date.month ? ` month="--${String(date.month).padStart(2, "0")}"` : "";
  return ` year="${date.year}"${month}`;
}

function periodElement(entry: CVEntry, indent: string): string {
  if (!entry.date) return "";

  const [rawFrom, rawTo] = splitRange(entry.date);
  const from = parsePartialDate(rawFrom);
  if (!from) return "";

  const lines = [`${indent}<Period>`, `${indent}  <From${dateAttrs(from)}/>`];

  if (rawTo) {
    const to = parsePartialDate(rawTo);
    if (to) lines.push(`${indent}  <To${dateAttrs(to)}/>`);
  }
  lines.push(`${indent}  <Current>false</Current>`);
  lines.push(`${indent}</Period>`);

  return lines.join("\n") + "\n";
}

function countryElement(location: string, indent: string): string {
  const tail = location.split(",").pop()?.trim() ?? "";
  const code = COUNTRY_CODES[tail.toLowerCase()];
  if (!code) return "";

  return (
    `${indent}<Country>\n` +
    `${indent}  <Code>${code}</Code>\n` +
    `${indent}  <Label>${esc(tail)}</Label>\n` +
    `${indent}</Country>\n`
  );
}

function activities(entry: CVEntry): string {
  return entry.highlights.map((h) => markupToPlain(h).trim()).filter(Boolean).join("\n");
}

export function generateSkillsPassportXml(cv: CV, generatedAt?: string): string {
  const timestamp = generatedAt ?? new Date().toISOString();
  const visible = cv.sections.filter((section) => !section.hidden);
  const byBlock = (block: string) => visible.filter((s) => s.europass === block);

  const work = byBlock("work").flatMap((s) =>
    s.kind === "entries" ? (s as EntriesSection).entries : []
  );
  const education = byBlock("education").flatMap((s) =>
    s.kind === "entries" ? (s as EntriesSection).entries : []
  );
  const skills = byBlock("skills").flatMap((s) =>
    s.kind === "skills" ? (s as SkillsSection).groups : []
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<SkillsPassport xmlns="${NAMESPACE}" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="${SCHEMA_LOCATION}" locale="en">
  <DocumentInfo>
    <DocumentType>ECV</DocumentType>
    <CreationDate>${timestamp}</CreationDate>
    <LastUpdateDate>${timestamp}</LastUpdateDate>
    <XSDVersion>${XSD_VERSION}</XSDVersion>
    <Generator>rafid-website</Generator>
  </DocumentInfo>
  <LearnerInfo>
${identification(cv)}${headline(cv)}${workList(work)}${educationList(education)}${skillsBlock(skills)}${achievements([...byBlock("about"), ...byBlock("additional")])}  </LearnerInfo>
</SkillsPassport>
`;
}

function identification(cv: CV): string {
  const { profile } = cv;
  const parts = markupToPlain(profile.name).trim().split(/\s+/);
  const surname = parts.length > 1 ? parts.pop()! : "";
  const firstName = parts.join(" ");
  const contact: string[] = [];

  if (profile.location) {
    contact.push(
      `        <Address>\n` +
        `          <Contact>\n` +
        `            <Municipality>${esc(profile.location.split(",")[0].trim())}</Municipality>\n` +
        countryElement(profile.location, "            ") +
        `          </Contact>\n` +
        `        </Address>\n`
    );
  }
  if (profile.email) {
    contact.push(
      `        <Email>\n          <Contact>${esc(profile.email)}</Contact>\n        </Email>\n`
    );
  }
  if (profile.phone) {
    contact.push(
      `        <TelephoneList>\n` +
        `          <Telephone>\n` +
        `            <Contact>${esc(profile.phoneHref || profile.phone)}</Contact>\n` +
        `            <Use><Code>mobile</Code></Use>\n` +
        `          </Telephone>\n` +
        `        </TelephoneList>\n`
    );
  }
  if (profile.githubUrl) {
    contact.push(
      `        <WebsiteList>\n` +
        `          <Website>\n` +
        `            <Contact>${esc(profile.githubUrl)}</Contact>\n` +
        `            <Use><Code>personal</Code></Use>\n` +
        `          </Website>\n` +
        `        </WebsiteList>\n`
    );
  }

  return (
    `    <Identification>\n` +
    `      <PersonName>\n` +
    `        <FirstName>${esc(firstName)}</FirstName>\n` +
    `        <Surname>${esc(surname)}</Surname>\n` +
    `      </PersonName>\n` +
    (contact.length > 0 ? `      <ContactInfo>\n${contact.join("")}      </ContactInfo>\n` : "") +
    `    </Identification>\n`
  );
}

/**
 * V3.0 allows only preferred_job / job_applied_for / studies_applied_for /
 * position for the headline code — "personal_statement" was added in a later
 * revision and fails validation here. So the headline carries the tagline as a
 * "position", and the summary prose goes to AchievementList instead.
 */
function headline(cv: CV): string {
  const tagline = markupToPlain(cv.profile.tagline).trim();
  if (!tagline) return "";

  return (
    `    <Headline>\n` +
    `      <Type>\n        <Code>position</Code>\n        <Label>Position</Label>\n      </Type>\n` +
    `      <Description>\n        <Label>${esc(tagline)}</Label>\n      </Description>\n` +
    `    </Headline>\n`
  );
}

function workList(entries: CVEntry[]): string {
  if (entries.length === 0) return "";

  const items = entries
    .map((entry) => {
      const employer = entry.subtitle ? markupToPlain(entry.subtitle).trim() : "";
      const acts = activities(entry);
      return (
        `      <WorkExperience>\n` +
        periodElement(entry, "        ") +
        `        <Position><Label>${plain(entry.title)}</Label></Position>\n` +
        (acts ? `        <Activities>${esc(acts)}</Activities>\n` : "") +
        (employer
          ? `        <Employer>\n          <Name>${esc(employer)}</Name>\n        </Employer>\n`
          : "") +
        `      </WorkExperience>\n`
      );
    })
    .join("");

  return `    <WorkExperienceList>\n${items}    </WorkExperienceList>\n`;
}

function educationList(entries: CVEntry[]): string {
  if (entries.length === 0) return "";

  const items = entries
    .map((entry) => {
      const organisation = markupToPlain(entry.title).trim();
      const title = entry.subtitle ? markupToPlain(entry.subtitle).trim() : organisation;
      const notes = [entry.note ? markupToPlain(entry.note).trim() : "", activities(entry)]
        .filter(Boolean)
        .join("\n");

      return (
        `      <Education>\n` +
        periodElement(entry, "        ") +
        `        <Title>${esc(title)}</Title>\n` +
        (notes ? `        <Activities>${esc(notes)}</Activities>\n` : "") +
        `        <Organisation>\n          <Name>${esc(organisation)}</Name>\n        </Organisation>\n` +
        `      </Education>\n`
      );
    })
    .join("");

  return `    <EducationList>\n${items}    </EducationList>\n`;
}

function skillsBlock(groups: SkillsSection["groups"]): string {
  const lines = groups
    .map((group) => `${markupToPlain(group.label)}: ${markupToPlain(group.value)}`)
    .join("\n");
  if (!lines) return "";

  return (
    `    <Skills>\n` +
    `      <Computer>\n        <Description>${esc(lines)}</Description>\n      </Computer>\n` +
    `    </Skills>\n`
  );
}

function achievements(sections: CV["sections"]): string {
  const items = sections
    .map((section) => {
      const body = achievementBody(section);
      if (!body) return "";
      return (
        `      <Achievement>\n` +
        `        <Title>\n          <Label>${plain(section.title)}</Label>\n        </Title>\n` +
        `        <Description>${esc(body)}</Description>\n` +
        `      </Achievement>\n`
      );
    })
    .filter(Boolean)
    .join("");

  if (!items) return "";
  return `    <AchievementList>\n${items}    </AchievementList>\n`;
}

function achievementBody(section: CV["sections"][number]): string {
  if (section.kind === "entries") {
    return (section as EntriesSection).entries
      .map((entry) => {
        const head = [
          markupToPlain(entry.title).trim(),
          entry.date ? `(${markupToPlain(entry.date).trim()})` : "",
        ]
          .filter(Boolean)
          .join(" ");
        const rest = [
          entry.subtitle ? markupToPlain(entry.subtitle).trim() : "",
          entry.link ? entry.link.url : "",
          activities(entry),
        ]
          .filter(Boolean)
          .join("\n");
        return rest ? `${head}\n${rest}` : head;
      })
      .join("\n\n");
  }

  if (section.kind === "references") {
    return (section as ReferencesSection).people
      .map((person) =>
        [
          markupToPlain(person.name).trim(),
          markupToPlain(person.affiliation).trim(),
          [person.email, person.phone].filter(Boolean).join(" | "),
        ]
          .filter(Boolean)
          .join("\n")
      )
      .join("\n\n");
  }

  if (section.kind === "text") {
    return markupToPlain((section as TextSection).body).trim();
  }

  return "";
}

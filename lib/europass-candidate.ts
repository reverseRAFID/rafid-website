/**
 * Generates the Europass XML that europass.europa.eu actually imports.
 *
 * This is NOT the published Cedefop "Europass XML" (SkillsPassport, V3.x).
 * That format is rejected by the site today — verified by uploading Europass's
 * own published sample, which is refused with "No converter for this type of
 * XML". The live format is an HR-XML 3 / OAGIS 9 <Candidate> document.
 *
 * There is no public XSD for it. Everything here is modelled element-for-element
 * on reference/europass-candidate-sample.xml, which was exported from Europass
 * itself — see reference/README.md. Element order matters, so keep it.
 */

import { markupToPlain } from "./markup";
import type { CV, CVEntry, EntriesSection, SkillsSection } from "./cv-types";

const SCHEME_VERSION = "4.0";

/** Europass writes country codes lowercase, e.g. "bd". */
const COUNTRY_CODES: Record<string, string> = {
  bangladesh: "bd",
  "united states": "us",
  usa: "us",
  "united kingdom": "gb",
  germany: "de",
  netherlands: "nl",
  france: "fr",
  italy: "it",
  spain: "es",
  poland: "pl",
  japan: "jp",
  india: "in",
  canada: "ca",
  australia: "au",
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
  return markupToPlain(text).trim();
}

/**
 * Europass wants full ISO dates. The CV only carries month precision, so the
 * first of the month is used — the same convention the site's own date picker
 * produces when you type a month.
 */
function isoDate(text: string): string | null {
  const value = text.trim();

  const monthYear = value.match(/^([A-Za-z]+)\.?\s+(\d{4})$/);
  if (monthYear) {
    const month = MONTHS[monthYear[1].toLowerCase()];
    if (month) return `${monthYear[2]}-${String(month).padStart(2, "0")}-01`;
  }

  const yearOnly = value.match(/^(\d{4})$/);
  if (yearOnly) return `${yearOnly[1]}-01-01`;

  return null;
}

function splitRange(text: string): [string, string | null] {
  const parts = text.split(/\s*[–—]\s*|\s+-\s+/);
  if (parts.length >= 2) return [parts[0], parts.slice(1).join(" ")];
  return [text, null];
}

function period(entry: CVEntry): { start: string | null; end: string | null } {
  if (!entry.date) return { start: null, end: null };
  const [from, to] = splitRange(entry.date);
  return { start: isoDate(from), end: to ? isoDate(to) : null };
}

function countryCode(location: string): string {
  const tail = location.split(",").pop()?.trim().toLowerCase() ?? "";
  return COUNTRY_CODES[tail] ?? "";
}

function cityName(location: string): string {
  return location.split(",")[0]?.trim() ?? "";
}

/** Description fields carry HTML, escaped, exactly as the site exports it. */
function description(entry: CVEntry): string {
  const text = entry.highlights.map((h) => plain(h)).filter(Boolean).join(" ");
  if (!text) return "";
  return esc(`<p>${esc(text)}</p>`.replace(/&amp;/g, "&"));
}

export function generateEuropassCandidateXml(cv: CV): string {
  const { profile } = cv;
  const nameParts = plain(profile.name).split(/\s+/);
  const familyName = nameParts.length > 1 ? nameParts.pop()! : "";
  const givenName = nameParts.join(" ");
  const country = countryCode(profile.location);
  void profile.email;
  void profile.phone;
  const city = cityName(profile.location);

  const visible = cv.sections.filter((s) => !s.hidden);
  const byBlock = (block: string) => visible.filter((s) => s.europass === block);

  const workEntries = byBlock("work").flatMap((s) =>
    s.kind === "entries" ? (s as EntriesSection).entries : []
  );
  const educationEntries = byBlock("education").flatMap((s) =>
    s.kind === "entries" ? (s as EntriesSection).entries : []
  );
  const skillGroups = byBlock("skills").flatMap((s) =>
    s.kind === "skills" ? (s as SkillsSection).groups : []
  );

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Candidate xsi:schemaLocation="http://www.europass.eu/1.0 Candidate.xsd" xmlns="http://www.europass.eu/1.0" xmlns:oa="http://www.openapplications.org/oagis/9" xmlns:eures="http://www.europass_eures.eu/1.0" xmlns:hr="http://www.hr-xml.org/3" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
    <hr:DocumentID schemeID="Test-0001" schemeName="DocumentIdentifier" schemeAgencyName="EUROPASS" schemeVersionID="${SCHEME_VERSION}"/>
    <CandidateSupplier>
        <hr:PartyID schemeID="Test-0001" schemeName="PartyID" schemeAgencyName="EUROPASS" schemeVersionID="1.0"/>
        <hr:PartyName>Owner</hr:PartyName>
        <PersonContact>
            <PersonName>
                <oa:GivenName>${esc(givenName)}</oa:GivenName>
                <hr:FamilyName>${esc(familyName)}</hr:FamilyName>
            </PersonName>
        </PersonContact>
        <hr:PrecedenceCode>1</hr:PrecedenceCode>
    </CandidateSupplier>
    <CandidatePerson>
        <PersonName>
            <oa:GivenName>${esc(givenName)}</oa:GivenName>
            <hr:FamilyName>${esc(familyName)}</hr:FamilyName>
        </PersonName>
        <Communication>
            <UseCode>home</UseCode>
            <Address type="home">
${city ? `                <oa:CityName>${esc(city)}</oa:CityName>\n` : ""}${country ? `                <CountryCode>${country}</CountryCode>\n` : ""}            </Address>
        </Communication>
        <hr:BirthDate></hr:BirthDate>
    </CandidatePerson>
    <CandidateProfile languageCode="en">
        <hr:ID schemeID="Test-0001" schemeName="CandidateProfileID" schemeAgencyName="EUROPASS" schemeVersionID="1.0"/>
        <EmploymentHistory>
${workEntries.map((entry) => employerHistory(entry, city, country)).join("")}        </EmploymentHistory>
        <EducationHistory>
${educationEntries.map((entry) => educationAttendance(entry, city, country)).join("")}        </EducationHistory>
        <eures:Licenses/>
        <Certifications/>
        <PublicationHistory/>
        <PersonQualifications/>
        <EmploymentReferences/>
        <CreativeWorks/>
        <Projects/>
        <SocialAndPoliticalActivities/>
        <Skills>
${skillGroups.flatMap((group) => splitSkills(group.value)).map(competency).join("")}        </Skills>
        <NetworksAndMemberships/>
        <ConferencesAndSeminars/>
        <VoluntaryWorks/>
        <CourseCertifications/>
    </CandidateProfile>
    <RenderingInformation>
        <Design>
            <Template>Template1</Template>
            <Color>Default</Color>
            <FontSize>Medium</FontSize>
            <Logo>FirstPage</Logo>
            <PageNumbers>false</PageNumbers>
            <SectionsOrder>
                <Section>
                    <Title>work-experience</Title>
                </Section>
                <Section>
                    <Title>education-training</Title>
                </Section>
                <Section>
                    <Title>profile-skills</Title>
                </Section>
            </SectionsOrder>
        </Design>
    </RenderingInformation>
</Candidate>
`;
}

function employerHistory(entry: CVEntry, fallbackCity: string, fallbackCountry: string): string {
  const { start, end } = period(entry);
  const employer = entry.subtitle ? plain(entry.subtitle).split(",")[0].trim() : "";
  const desc = description(entry);

  return `            <EmployerHistory>
                <hr:OrganizationName>${esc(employer)}</hr:OrganizationName>
                <OrganizationContact>
                    <Communication>
                        <Address>
                            <oa:CityName>${esc(fallbackCity)}</oa:CityName>
                            <CountryCode>${fallbackCountry}</CountryCode>
                        </Address>
                    </Communication>
                </OrganizationContact>
                <PositionHistory>
                    <PositionTitle typeCode="FREETEXT">${esc(plain(entry.title))}</PositionTitle>
                    <eures:EmploymentPeriod>
${start ? `                        <eures:StartDate>
                            <hr:FormattedDateTime>${start}</hr:FormattedDateTime>
                        </eures:StartDate>\n` : ""}${end ? `                        <eures:EndDate>
                            <hr:FormattedDateTime>${end}</hr:FormattedDateTime>
                        </eures:EndDate>\n` : ""}                        <hr:CurrentIndicator>false</hr:CurrentIndicator>
                    </eures:EmploymentPeriod>
${desc ? `                    <oa:Description>${desc}</oa:Description>\n` : ""}                    <City>${esc(fallbackCity)}</City>
                    <Country>${fallbackCountry}</Country>
                </PositionHistory>
            </EmployerHistory>
`;
}

function educationAttendance(entry: CVEntry, fallbackCity: string, fallbackCountry: string): string {
  // Only the end date: the reference export omits a start date for education,
  // and this mapper rejects elements it does not expect.
  const { end } = period(entry);
  // In the CV an education entry's title is the institution and the subtitle is
  // the qualification — the reverse of Europass's arrangement.
  const organisation = plain(entry.title);
  const degree = entry.subtitle ? plain(entry.subtitle).split(",")[0].trim() : organisation;

  return `            <EducationOrganizationAttendance>
                <hr:OrganizationName>${esc(organisation)}</hr:OrganizationName>
                <OrganizationContact>
                    <Communication>
                        <Address>
                            <oa:CityName>${esc(fallbackCity)}</oa:CityName>
                            <CountryCode>${fallbackCountry}</CountryCode>
                        </Address>
                    </Communication>
                </OrganizationContact>
                <AttendancePeriod>
${end ? `                    <EndDate>
                        <hr:FormattedDateTime>${end}</hr:FormattedDateTime>
                    </EndDate>\n` : ""}                    <Ongoing>false</Ongoing>
                </AttendancePeriod>
                <EducationDegree>
                    <hr:DegreeName>${esc(degree)}</hr:DegreeName>
                    <NationalClassification></NationalClassification>
                    <CreditType></CreditType>
                    <NumberOfCredit></NumberOfCredit>
                </EducationDegree>
            </EducationOrganizationAttendance>
`;
}

/** "C/C++, Python, Java" becomes one competency each, as EURES expects. */
function splitSkills(value: string): string[] {
  return plain(value)
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

/**
 * Free-text competency.
 *
 * hr:TaxonomyID is mandatory even for unclassified skills — omitting it makes
 * the importer fail with a NullPointerException on
 * PersonCompetencyType.getTaxonomyID(). CompetencyID is left out because it
 * holds an ESCO URI, and inventing one would be worse than an unclassified
 * skill.
 */
function competency(name: string): string {
  return `            <PersonCompetency>
                <hr:TaxonomyID>FREETEXT</hr:TaxonomyID>
                <hr:CompetencyName>${esc(name)}</hr:CompetencyName>
            </PersonCompetency>
`;
}

/**
 * Normalises an untrusted object into a well-formed CV.
 *
 * The save Server Action is reachable by direct POST with an arbitrary body,
 * not only through the editor UI, so nothing from the client is trusted. Every
 * field is coerced to its expected type and unknown keys are dropped. A
 * malformed payload therefore yields a valid-but-empty CV rather than a
 * corrupt .tex that fails to compile for whoever downloads it next.
 */

import type {
  CV,
  CVEntry,
  CVReference,
  CVSection,
  CVSkillGroup,
  EntriesSection,
  ReferencesSection,
  SkillsSection,
  TextSection,
} from "./cv-types";

/** Guards against a pathological payload being committed to the repo. */
const MAX_STRING = 20_000;
const MAX_LIST = 500;

function str(value: unknown, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, MAX_STRING);
}

function bool(value: unknown): boolean {
  return value === true;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value.slice(0, MAX_LIST) : [];
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

let fallbackId = 0;
function id(value: unknown, prefix: string): string {
  const candidate = str(value).trim();
  if (candidate) return candidate.slice(0, 120);
  fallbackId += 1;
  return `${prefix}-${fallbackId}`;
}

/** Drops empty strings so optional fields stay absent rather than blank. */
function optional(value: string): string | undefined {
  return value.trim() ? value : undefined;
}

export function sanitiseCV(input: unknown): CV {
  const raw = record(input);
  const profile = record(raw.profile);

  return {
    profile: {
      name: str(profile.name, "Unnamed"),
      tagline: str(profile.tagline),
      location: str(profile.location),
      email: str(profile.email),
      phone: str(profile.phone),
      phoneHref: str(profile.phoneHref),
      github: str(profile.github),
      githubUrl: str(profile.githubUrl),
      photo: str(profile.photo),
    },
    tabs: list(raw.tabs)
      .map((tab) => str(tab).trim())
      .filter((tab) => tab.length > 0),
    sections: list(raw.sections)
      .map(sanitiseSection)
      .filter((section): section is CVSection => section !== null),
  };
}

function sanitiseSection(input: unknown): CVSection | null {
  const raw = record(input);
  const tab = str(raw.tab).trim();
  const europass = str(raw.europass).trim();
  const validBlocks = ["about", "work", "education", "skills", "additional"];
  const base = {
    id: id(raw.id, "section"),
    title: str(raw.title),
    ...(bool(raw.hidden) ? { hidden: true } : {}),
    ...(tab ? { tab } : {}),
    ...(validBlocks.includes(europass)
      ? { europass: europass as CVSection["europass"] }
      : {}),
  };

  switch (raw.kind) {
    case "text": {
      const section: TextSection = {
        ...base,
        kind: "text",
        body: str(raw.body),
        ...(bool(raw.useAsIntro) ? { useAsIntro: true } : {}),
      };
      return section;
    }
    case "entries": {
      const section: EntriesSection = {
        ...base,
        kind: "entries",
        style: raw.style === "break" ? "break" : "para",
        entries: list(raw.entries).map(sanitiseEntry),
      };
      return section;
    }
    case "skills": {
      const section: SkillsSection = {
        ...base,
        kind: "skills",
        groups: list(raw.groups).map(sanitiseSkillGroup),
      };
      return section;
    }
    case "references": {
      const section: ReferencesSection = {
        ...base,
        kind: "references",
        people: list(raw.people).map(sanitiseReference),
      };
      return section;
    }
    default:
      return null;
  }
}

function sanitiseEntry(input: unknown): CVEntry {
  const raw = record(input);
  const link = record(raw.link);
  const linkLabel = str(link.label);
  const linkUrl = str(link.url);

  return {
    id: id(raw.id, "entry"),
    title: str(raw.title),
    subtitle: optional(str(raw.subtitle)),
    date: optional(str(raw.date)),
    note: optional(str(raw.note)),
    ...(linkLabel && linkUrl ? { link: { label: linkLabel, url: linkUrl } } : {}),
    ...(str(raw.image).trim() ? { image: str(raw.image).trim() } : {}),
    ...(bool(raw.featured) ? { featured: true } : {}),
    highlights: list(raw.highlights)
      .map((highlight) => str(highlight))
      .filter((highlight) => highlight.trim().length > 0),
  };
}

function sanitiseSkillGroup(input: unknown): CVSkillGroup {
  const raw = record(input);
  return {
    id: id(raw.id, "skill"),
    label: str(raw.label),
    value: str(raw.value),
  };
}

function sanitiseReference(input: unknown): CVReference {
  const raw = record(input);
  return {
    id: id(raw.id, "reference"),
    name: str(raw.name),
    affiliation: str(raw.affiliation),
    email: str(raw.email),
    phone: str(raw.phone),
  };
}

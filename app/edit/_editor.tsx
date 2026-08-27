"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { CVView } from "@/app/_components/cv-view";
import { generateLatex } from "@/lib/latex";
import { generateEuropassLatex } from "@/lib/latex-europass";
import { resolveTabs } from "@/lib/tabs";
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
} from "@/lib/cv-types";
import { logout, saveCV, type ActionResult } from "./actions";
import { Field, ListControls, Panel, TextArea, Toggle } from "./_fields";
import { ThemeToggle } from "@/app/_components/theme-toggle";

type Tab = "content" | "preview" | "latex";

const MARKUP_HINT = "**bold**, *italic*, [label](url)";

function newId(prefix: string): string {
  const suffix =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now()).slice(-8);
  return `${prefix}-${suffix}`;
}

function replaceAt<T>(items: T[], index: number, value: T): T[] {
  const next = [...items];
  next[index] = value;
  return next;
}

function removeAt<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function Editor({ initialCV }: { initialCV: CV }) {
  const [cv, setCV] = useState<CV>(initialCV);
  const [savedCV, setSavedCV] = useState<CV>(initialCV);
  const [tab, setTab] = useState<Tab>("content");
  const [status, setStatus] = useState<ActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  const dirty = useMemo(
    () => JSON.stringify(cv) !== JSON.stringify(savedCV),
    [cv, savedCV]
  );

  // Generated in the browser from the same modules the server uses, so these
  // are the actual files that will be written — not mock-ups of them.
  const latex = useMemo(() => generateLatex(cv), [cv]);
  const europassLatex = useMemo(() => generateEuropassLatex(cv), [cv]);
  const [latexDoc, setLatexDoc] = useState<"ats" | "europass">("ats");

  // The preview renders the real navbar, so it needs its own active-tab state.
  const previewTabs = useMemo(() => resolveTabs(cv), [cv]);
  const [previewSlug, setPreviewSlug] = useState("");
  const activePreviewSlug =
    previewTabs.find((t) => t.slug === previewSlug)?.slug ??
    previewTabs[0]?.slug ??
    "";

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function handleSave() {
    const snapshot = cv;
    startTransition(async () => {
      const result = await saveCV(snapshot);
      setStatus(result);
      if (result.ok) setSavedCV(snapshot);
    });
  }

  function updateSection(index: number, section: CVSection) {
    setCV((prev) => ({ ...prev, sections: replaceAt(prev.sections, index, section) }));
  }

  function addSection(kind: CVSection["kind"]) {
    const base = { id: newId(kind), title: "New section" };
    const section: CVSection =
      kind === "text"
        ? { ...base, kind: "text", body: "" }
        : kind === "entries"
          ? { ...base, kind: "entries", style: "para", entries: [] }
          : kind === "skills"
            ? { ...base, kind: "skills", groups: [] }
            : { ...base, kind: "references", people: [] };

    setCV((prev) => ({ ...prev, sections: [...prev.sections, section] }));
  }

  return (
    <div className="editor">
      <header className="editor-bar">
        <div className="editor-bar-left">
          <strong>CV editor</strong>
          <nav className="tabs">
            {(
              [
                ["content", "Content"],
                ["preview", "Preview"],
                ["latex", "LaTeX"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`tab${tab === key ? " is-active" : ""}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="editor-bar-right">
          <ThemeToggle />
          <span className={`dirty-dot${dirty ? " is-dirty" : ""}`}>
            {dirty ? "Unsaved changes" : "Saved"}
          </span>
          <button
            type="button"
            className="button button-primary"
            onClick={handleSave}
            disabled={pending || !dirty}
          >
            {pending ? "Saving…" : "Save"}
          </button>
          <form action={logout}>
            <button type="submit" className="button button-quiet">
              Sign out
            </button>
          </form>
        </div>
      </header>

      {status && (
        <p className={`editor-status${status.ok ? " is-ok" : " is-error"}`}>
          {status.message}
        </p>
      )}

      {tab === "content" && (
        <div className="editor-body">
          <ProfileEditor
            cv={cv}
            onChange={(profile) => setCV((prev) => ({ ...prev, profile }))}
          />

          {cv.sections.map((section, index) => (
            <SectionEditor
              key={section.id}
              section={section}
              onChange={(next) => updateSection(index, next)}
              onMoveUp={() =>
                setCV((prev) => ({
                  ...prev,
                  sections: moveItem(prev.sections, index, index - 1),
                }))
              }
              onMoveDown={() =>
                setCV((prev) => ({
                  ...prev,
                  sections: moveItem(prev.sections, index, index + 1),
                }))
              }
              onRemove={() =>
                setCV((prev) => ({
                  ...prev,
                  sections: removeAt(prev.sections, index),
                }))
              }
              canMoveUp={index > 0}
              canMoveDown={index < cv.sections.length - 1}
            />
          ))}

          <div className="add-section">
            <span>Add section:</span>
            {(
              [
                ["entries", "Entries"],
                ["text", "Text"],
                ["skills", "Skills"],
                ["references", "References"],
              ] as const
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                className="button"
                onClick={() => addSection(kind)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "preview" && (
        <div className="wrap preview-pane">
          <CVView
            cv={cv}
            tabs={previewTabs}
            activeSlug={activePreviewSlug}
            onTabSelect={setPreviewSlug}
          />
        </div>
      )}

      {tab === "latex" && (
        <div className="editor-body">
          <nav className="tabs">
            {(
              [
                ["ats", "main_reordered.tex"],
                ["europass", "europass.tex"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`tab${latexDoc === key ? " is-active" : ""}`}
                onClick={() => setLatexDoc(key)}
              >
                {label}
              </button>
            ))}
          </nav>
          <p className="editor-note">
            Exactly what will be written when you save, generated from the
            fields above by the same code that runs on the server.
            {latexDoc === "europass" &&
              " Europass has fixed headings, so several sections collapse into one block — set each section's Europass block below its title."}
          </p>
          <pre className="latex-preview">
            {latexDoc === "ats" ? latex : europassLatex}
          </pre>
        </div>
      )}
    </div>
  );
}

function ProfileEditor({
  cv,
  onChange,
}: {
  cv: CV;
  onChange: (profile: CV["profile"]) => void;
}) {
  const { profile } = cv;
  const set = (field: keyof CV["profile"]) => (value: string) =>
    onChange({ ...profile, [field]: value });

  return (
    <Panel title="Profile">
      <div className="field-grid">
        <Field label="Name" value={profile.name} onChange={set("name")} />
        <Field label="Tagline" value={profile.tagline} onChange={set("tagline")} />
        <Field label="Location" value={profile.location} onChange={set("location")} />
        <Field label="Email" value={profile.email} onChange={set("email")} />
        <Field label="Phone (shown)" value={profile.phone} onChange={set("phone")} />
        <Field
          label="Phone (dial)"
          value={profile.phoneHref}
          onChange={set("phoneHref")}
          hint="used in the tel: link"
        />
        <Field label="GitHub handle" value={profile.github} onChange={set("github")} />
        <Field label="GitHub URL" value={profile.githubUrl} onChange={set("githubUrl")} />
        <Field
          label="Photo"
          value={profile.photo}
          onChange={set("photo")}
          placeholder="/profile.jpg"
          hint="path under /public; leave blank for no photo"
        />
      </div>
    </Panel>
  );
}

function SectionEditor({
  section,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
}: {
  section: CVSection;
  onChange: (section: CVSection) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <Panel
      title={
        <input
          className="panel-title-input"
          value={section.title}
          onChange={(event) => onChange({ ...section, title: event.target.value })}
          aria-label="Section title"
        />
      }
      controls={
        <div className="panel-controls">
          <label className="field field-tab">
            <span className="field-label">Tab</span>
            <input
              className="field-input"
              value={section.tab ?? ""}
              placeholder="none"
              onChange={(event) =>
                onChange({ ...section, tab: event.target.value || undefined })
              }
            />
          </label>
          <label className="field field-tab field-europass">
            <span className="field-label">Europass</span>
            <select
              className="field-input"
              value={section.europass ?? ""}
              onChange={(event) =>
                onChange({
                  ...section,
                  europass:
                    (event.target.value as CVSection["europass"]) || undefined,
                })
              }
            >
              <option value="">omit</option>
              <option value="about">About me</option>
              <option value="work">Work experience</option>
              <option value="education">Education and training</option>
              <option value="skills">Personal skills</option>
              <option value="additional">Additional information</option>
            </select>
          </label>
          <Toggle
            label="Hidden"
            checked={section.hidden === true}
            onChange={(hidden) =>
              onChange({ ...section, hidden: hidden ? true : undefined })
            }
          />
          <ListControls
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onRemove={onRemove}
            canMoveUp={canMoveUp}
            canMoveDown={canMoveDown}
            removeLabel="Delete section"
          />
        </div>
      }
    >
      {section.kind === "text" && (
        <TextSectionEditor section={section} onChange={onChange} />
      )}
      {section.kind === "entries" && (
        <EntriesEditor section={section} onChange={onChange} />
      )}
      {section.kind === "skills" && (
        <SkillsEditor section={section} onChange={onChange} />
      )}
      {section.kind === "references" && (
        <ReferencesEditor section={section} onChange={onChange} />
      )}
    </Panel>
  );
}

function TextSectionEditor({
  section,
  onChange,
}: {
  section: TextSection;
  onChange: (section: CVSection) => void;
}) {
  return (
    <>
      <TextArea
        label="Body"
        rows={5}
        hint={MARKUP_HINT}
        value={section.body}
        onChange={(body) => onChange({ ...section, body })}
      />
      <Toggle
        label="Show as the header bio on the website (still a section in the PDF)"
        checked={section.useAsIntro === true}
        onChange={(useAsIntro) =>
          onChange({ ...section, useAsIntro: useAsIntro ? true : undefined })
        }
      />
    </>
  );
}

function EntriesEditor({
  section,
  onChange,
}: {
  section: EntriesSection;
  onChange: (section: CVSection) => void;
}) {
  function setEntries(entries: CVEntry[]) {
    onChange({ ...section, entries });
  }

  return (
    <>
      <label className="field field-inline">
        <span className="field-label">
          Title / subtitle layout
          <span className="field-hint">affects the LaTeX only</span>
        </span>
        <select
          className="field-input"
          value={section.style}
          onChange={(event) =>
            onChange({
              ...section,
              style: event.target.value === "break" ? "break" : "para",
            })
          }
        >
          <option value="para">Separate paragraphs</option>
          <option value="break">Line break</option>
        </select>
      </label>

      {section.entries.map((entry, index) => (
        <EntryEditor
          key={entry.id}
          entry={entry}
          onChange={(next) => setEntries(replaceAt(section.entries, index, next))}
          onMoveUp={() => setEntries(moveItem(section.entries, index, index - 1))}
          onMoveDown={() => setEntries(moveItem(section.entries, index, index + 1))}
          onRemove={() => setEntries(removeAt(section.entries, index))}
          canMoveUp={index > 0}
          canMoveDown={index < section.entries.length - 1}
        />
      ))}

      <button
        type="button"
        className="button"
        onClick={() =>
          setEntries([
            ...section.entries,
            { id: newId("entry"), title: "", highlights: [] },
          ])
        }
      >
        Add entry
      </button>
    </>
  );
}

function EntryEditor({
  entry,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  canMoveUp,
  canMoveDown,
}: {
  entry: CVEntry;
  onChange: (entry: CVEntry) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  return (
    <div className="subpanel">
      <div className="subpanel-head">
        <span className="subpanel-title">{entry.title || "Untitled entry"}</span>
        <ListControls
          onMoveUp={onMoveUp}
          onMoveDown={onMoveDown}
          onRemove={onRemove}
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
        />
      </div>

      <div className="field-grid">
        <Field
          label="Title"
          value={entry.title}
          onChange={(title) => onChange({ ...entry, title })}
          hint={MARKUP_HINT}
        />
        <Field
          label="Subtitle"
          value={entry.subtitle ?? ""}
          onChange={(subtitle) => onChange({ ...entry, subtitle })}
          hint="wrap in *…* to italicise"
        />
        <Field
          label="Date"
          value={entry.date ?? ""}
          onChange={(date) => onChange({ ...entry, date })}
        />
        <Field
          label="Note"
          value={entry.note ?? ""}
          onChange={(note) => onChange({ ...entry, note })}
          hint="second right-hand line, e.g. CGPA"
        />
        <Field
          label="Link text"
          value={entry.link?.label ?? ""}
          onChange={(label) =>
            onChange({ ...entry, link: { label, url: entry.link?.url ?? "" } })
          }
        />
        <Field
          label="Link URL"
          value={entry.link?.url ?? ""}
          onChange={(url) =>
            onChange({ ...entry, link: { label: entry.link?.label ?? "", url } })
          }
        />
      </div>

      <div className="field-grid">
        <Field
          label="Thumbnail"
          value={entry.image ?? ""}
          onChange={(image) => onChange({ ...entry, image: image || undefined })}
          placeholder="/projects/rover.jpg"
          hint="path under /public; website only"
        />
      </div>

      <Toggle
        label="Highlight this entry (pale yellow row)"
        checked={entry.featured === true}
        onChange={(featured) =>
          onChange({ ...entry, featured: featured ? true : undefined })
        }
      />

      <TextArea
        label="Bullet points"
        rows={Math.max(3, entry.highlights.length + 1)}
        hint="one per line"
        value={entry.highlights.join("\n")}
        onChange={(value) => onChange({ ...entry, highlights: value.split("\n") })}
      />
    </div>
  );
}

function SkillsEditor({
  section,
  onChange,
}: {
  section: SkillsSection;
  onChange: (section: CVSection) => void;
}) {
  function setGroups(groups: CVSkillGroup[]) {
    onChange({ ...section, groups });
  }

  return (
    <>
      {section.groups.map((group, index) => (
        <div className="subpanel" key={group.id}>
          <div className="subpanel-head">
            <span className="subpanel-title">{group.label || "Untitled group"}</span>
            <ListControls
              onMoveUp={() => setGroups(moveItem(section.groups, index, index - 1))}
              onMoveDown={() => setGroups(moveItem(section.groups, index, index + 1))}
              onRemove={() => setGroups(removeAt(section.groups, index))}
              canMoveUp={index > 0}
              canMoveDown={index < section.groups.length - 1}
            />
          </div>
          <Field
            label="Label"
            value={group.label}
            onChange={(label) =>
              setGroups(replaceAt(section.groups, index, { ...group, label }))
            }
          />
          <TextArea
            label="Value"
            rows={2}
            value={group.value}
            onChange={(value) =>
              setGroups(replaceAt(section.groups, index, { ...group, value }))
            }
          />
        </div>
      ))}

      <button
        type="button"
        className="button"
        onClick={() =>
          setGroups([...section.groups, { id: newId("skill"), label: "", value: "" }])
        }
      >
        Add skill group
      </button>
    </>
  );
}

function ReferencesEditor({
  section,
  onChange,
}: {
  section: ReferencesSection;
  onChange: (section: CVSection) => void;
}) {
  function setPeople(people: CVReference[]) {
    onChange({ ...section, people });
  }

  return (
    <>
      {section.people.map((person, index) => (
        <div className="subpanel" key={person.id}>
          <div className="subpanel-head">
            <span className="subpanel-title">{person.name || "Unnamed referee"}</span>
            <ListControls
              onMoveUp={() => setPeople(moveItem(section.people, index, index - 1))}
              onMoveDown={() => setPeople(moveItem(section.people, index, index + 1))}
              onRemove={() => setPeople(removeAt(section.people, index))}
              canMoveUp={index > 0}
              canMoveDown={index < section.people.length - 1}
            />
          </div>
          <div className="field-grid">
            <Field
              label="Name"
              value={person.name}
              onChange={(name) =>
                setPeople(replaceAt(section.people, index, { ...person, name }))
              }
            />
            <Field
              label="Email"
              value={person.email}
              onChange={(email) =>
                setPeople(replaceAt(section.people, index, { ...person, email }))
              }
            />
            <Field
              label="Phone"
              value={person.phone}
              onChange={(phone) =>
                setPeople(replaceAt(section.people, index, { ...person, phone }))
              }
            />
          </div>
          <TextArea
            label="Affiliation"
            rows={2}
            value={person.affiliation}
            onChange={(affiliation) =>
              setPeople(replaceAt(section.people, index, { ...person, affiliation }))
            }
          />
        </div>
      ))}

      <button
        type="button"
        className="button"
        onClick={() =>
          setPeople([
            ...section.people,
            { id: newId("reference"), name: "", affiliation: "", email: "", phone: "" },
          ])
        }
      >
        Add referee
      </button>
    </>
  );
}

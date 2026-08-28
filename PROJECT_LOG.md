# Project log

Running record of what was built, why, and what is still open.
Newest entries at the top.

---

## 2026-08-28 — Publications and Research, from main_copy.pdf

`public/main_copy.pdf` turned out to hold two sections that were never in
`cv.json`, which is why the earlier "reorder publications" request had nothing
to reorder:

- **Publications** — one paper: *Analysis of Fictional Character Backstories
  Using NLP and Deep Learning*, ICCIT 2023, Cox's Bazar, DOI
  10.1109/ICCIT60459.2023.10441161.
- **Research** — two ongoing items: the VSR thesis (Jan 2025 –) and the
  Mongol-Tori antenna work (Apr 2024 –).

Both transcribed into `cv.json`. The DOI is a real link; the paper is marked
`featured` so it carries the pale highlight, the way the reference template
marks notable papers.

**Placement.** Publications is now the first navbar tab, so the landing page
opens on the academic work — the reference template's own structure. Tabs are
now Publications · Projects · Experience · CV. In the PDF the two new sections
sit where `main_copy.pdf` puts them: Publications straight after Summary,
Research after Experience. The CV is now 3 pages, same as main_copy.

**Not copied over:** `main_copy.pdf` carries an older Summary ("Undergraduate
student … School of Data Science") and a different Projects order. The current
`cv.json` text is newer and was left alone — only the two missing sections were
taken.

**One edit to the source text:** the thesis bullet reads "The reserach explores"
in the PDF; transcribed as "research".

## 2026-08-28 — Publications section

Asked to put publications first, then projects. There were no publications
anywhere in the CV — `main_reordered.tex` never had such a section, and the
Daily Star link is press coverage of Jogajog, not a publication. So this is a
new section, not a reorder, and it was left **empty**: inventing publications on
someone's CV is not a formatting decision.

Added `publications` to `cv.json` immediately before `projects`, on the
Projects tab, `hidden: true`.

Hidden because an empty section would otherwise render as a bare heading on the
site and an empty `\section` in the PDF. Verified both ways: with it hidden the
`.tex` contains no Publications section and the first tab renders
projects → competitions; with it temporarily unhidden the tab renders
publications → projects → competitions, which is the requested order.

To use it: open the editor, find Publications, add entries, untick Hidden.

## 2026-08-28 — mobile layout

Ran as a separate agent. Changes confined to `app/globals.css` and
`app/edit/_setup.tsx`; everything outside a `@media (max-width: 640px)` block is
just three rules (`body` overflow-wrap, `.field-grid`, the setup-table wrapper).

Fixed:
- `.setup-table` forced 67px of horizontal page scroll at 320px. Now wrapped in
  its own `overflow-x: auto` box.
- `.field-grid` `minmax(240px, 1fr)` overflowed its track inside `.subpanel`,
  and `.panel { overflow: hidden }` silently **clipped ~16px off the right of
  every input** in every entry, skill and referee. Invisible to an overflow
  check. Now `minmax(min(240px, 100%), 1fr)`.
- The masthead stacked with the portrait *below* the bio — ~230px of scrolling
  before the face appeared. `.masthead-text { order: 2 }` puts it first;
  portrait 200→148px.
- The sticky editor bar took 140px of a 568px screen; now 108px with *larger*
  hit boxes.
- Tap targets: the `↑`/`↓` list buttons were 27px wide and the Europass select
  28px tall. All now ≥40px, including the header links, which were 17px-tall
  inline text.

Verified independently after the agent reported: zero horizontal overflow at
320, 375 and 768 on `/`, `/experience`, `/cv` and `/edit`, and the masthead
renders correctly at 375px. Desktop was checked by fingerprinting every
element's box at 1200px before and after the three non-media-query rules —
identical on all five pages.

Known gap: at 768px tap targets stay at desktop sizing, because the breakpoint
is 640 and widening it would change the two-column layout. `@media (pointer:
coarse)` is the clean fix if iPad-portrait touch sizing matters.

## 2026-08-28 — stopped generating a Europass PDF; added schema-v3.0 XML

**Asked:** stop generating the Europass CV — the real one from europa.eu
(`public/Md. Rafid Khan.pdf`) looks nothing like it. Then: use the published
Europass XML Schema v3.0 from Interoperable Europe.

### The Europass PDF is gone

Right call. The `europasscv` LaTeX class renders the **2013** Europass layout;
the real export is the 2020+ template — blue frame, purple logo, structured
contact block. That rendering is Europass's own and cannot be reproduced in
LaTeX. Removed `lib/latex-europass.ts`, `europass.tex`, the `/europass.tex`
route, its PDF compilation, its editor preview tab, and its CI step.

### Two XML formats now, and they are not interchangeable

| File | Schema | Status |
| --- | --- | --- |
| `europass.xml` | Published Cedefop SkillsPassport **V3.0** | **XSD-validated.** Rejected by europass.europa.eu. |
| `europass-profile.xml` | HR-XML `<Candidate>` | Undocumented. **Verified importing** (HTTP 200). |

The V3.0 file is the one requested, and it now genuinely validates against the
official XSD — a check that was impossible before, because the schema is not
downloadable in working form. Getting there took some archaeology:

- Only 3 of the 11 required `.xsd` files still exist. The other 8 are
  `include`d/`import`ed from `europass.cedefop.europa.eu/xml/resources/`, which
  serves HTML for every path and is not mirrored. Local stubs replace those
  closed code lists with `xsd:string`, so structure and datatypes are checked
  but code-list membership is not. Each stub says so.
- The published `EuropassPrintingPreferences_V3.0-rc7.xsd` has a real defect: a
  pattern facet with an unmatched `)`, which stops the schema compiling in any
  conforming processor. Repaired locally, noted in the file.

Validation immediately earned its keep: it caught that `personal_statement` is
not a legal headline code in V3.0 (added in a later revision). The headline now
uses `position` with the tagline, and the summary prose moved to
`AchievementList`.

**Still true, and unchanged by any of this:** V3.0 does not import at
europass.europa.eu. That was established by uploading Europass's own published
sample and getting HTTP 410 "old format … not supported anymore". Hence keeping
`europass-profile.xml` alongside it.

## 2026-08-28 — tab icon

Deleted `app/favicon.ico` (the create-next-app Next.js logo) and replaced it
with `app/icon.tsx`, which generates the icon from `cv.json` via `next/og`:
initials in white on the site's `#1772d0` link blue.

Generated rather than a committed binary so it follows the name in cv.json
instead of going stale. Initials come from the last two words — "MD. Rafid Khan"
gives "RK", not "MRK".

## 2026-08-28 — Europass import actually works now

**Reported:** europa.eu would not accept `europass.pdf`; it only takes
"Adobe PDF + Europass XML" or "Europass XML".

Correct, and the first Europass attempt was wrong in a way no amount of polish
would have fixed. It was a PDF that *looked* like Europass with no
machine-readable payload at all.

### What the investigation found

Every step was tested against the live site rather than reasoned about.

| Uploaded | Result |
| --- | --- |
| Our Europass PDF (no XML) | "not Europass compliant" |
| Our XML, Cedefop v3.4 | 422 `invalid-xml` |
| Our XML, v3.0, after fixing dates | 410 `xml-not-supported`, "old format" |
| **Europass's own published sample XML** | **410 — same rejection** |

That last row settled it: the published Cedefop "Europass XML" (SkillsPassport,
V3.x) is dead. Europass rejects a file Europass themselves published. No
correction to a V3.x generator could ever have worked, and there is no public
XSD for what replaced it.

### Getting the real format

A profile was created on europa.eu from `content/cv.json`, exported as a Europass
CV, and the XML extracted from **inside** the resulting PDF — Europass embeds it
as `attachment.xml`. That file is now `reference/europass-candidate-sample.xml`
and is the only reliable description of the format that exists.

It is an HR-XML 3 / OAGIS 9 document: root `<Candidate>`, namespace
`http://www.europass.eu/1.0`, `schemeVersionID="4.0"` — not a revision of the
old schema but an entirely different one.

`lib/europass-candidate.ts` reproduces it element for element. Three findings,
each from a failed upload:

1. Dates are `<hr:FormattedDateTime>YYYY-MM-DD</hr:FormattedDateTime>`. (The
   old schema wanted XSD `gMonth`, `month="--08"` — a real bug found on the way,
   now moot.)
2. Elements the reference does not contain make the importer fail. Invented
   `<Communication>` blocks for email/phone and a `<StartDate>` under
   `AttendancePeriod` each produced `not-compliant: mapping XML to model: null`.
3. `PersonCompetency` **requires** `hr:TaxonomyID` even for unclassified skills.
   Omitting it threw a NullPointerException, which the API helpfully returned in
   full.

### Verified working

Both accepted formats were uploaded to europa.eu and imported (HTTP 200), with
all four roles arriving complete with dates, employers, locations and
descriptions:

- `/europass.xml` — the XML on its own.
- `/europass.pdf` — the same XML embedded as `attachment.xml`, matching
  Europass's own naming.

`lib/europass-xml.ts` (the legacy generator) was deleted rather than left
around: a file that produces a format nothing accepts is a trap.

**Note:** a Europass profile now exists on the user's account, created during
this work from cv.json. Personal fields absent from the CV — date of birth,
gender, nationality — were left blank rather than invented.

## 2026-08-27 — downloads became a floating button

**Asked:** make the download a floating button in the lower-right that pops up
the formats, and take it out of the CV section.

**Changed:**
- `app/_components/download-fab.tsx` — fixed bottom-right pill, opens a menu of
  all four formats above itself. Present on every tab, so the CV is one press
  away wherever the reader is, rather than only on the tab that happened to
  host the panel.
- The in-page Download section is gone, and with it the `downloadsTab` field in
  `cv.json` — dead config is worse than none.
- Closes on Escape, on click outside, and on choosing an item. Focus moves into
  the menu when it opens, and the button carries `aria-expanded` /
  `aria-haspopup`, so it is usable without a mouse.
- Narrow screens drop the label and leave a round icon button, so it never
  crowds the text. Hidden entirely in print.
- The menu caps its height against the viewport and scrolls, so a short window
  cannot strand the last format off-screen.

**Kept:** the single `CV` link in the header link row. It duplicates the
button's default entry, but it is the template's own convention and costs one
word.

**Also moved:** `DownloadItem` now lives in `lib/downloads.ts` rather than being
imported by it from `app/_components/` — a server module reaching up into the
component tree for a type had the dependency backwards.

## 2026-08-27 — Europass export, and downloads moved

**Asked:** add a Europass export alongside the ATS PDF, and put the download
option somewhere better.

### Europass

Uses the `europasscv` document class (the 2013 Europass layout), generated by
`lib/latex-europass.ts` from the same `content/cv.json`.

This is a **remapping, not a restyling**. Europass has a fixed, closed set of
headings, so several CV sections collapse into one Europass block. Each section
now carries a `europass` field naming its block, editable per section:

| CV section | Europass block |
| --- | --- |
| Summary | About me |
| Experience, Leadership | Work experience |
| Education, Certificates | Education and training |
| Technical Skills | Personal skills |
| Projects, Competitions, References | Additional information |

Blocks print in Europass's order regardless of CV order. A section with no
`europass` value is simply left out of the export.

The photo is included via `\IfFileExists`, so the document still compiles where
`public/profile.jpg` is absent rather than failing the build.

Two snags worth recording, both found by compiling rather than by reading:
`\ecvemail`/`\ecvgithubpage` run their argument through `\processlinks`
already, so passing an `\href` fails with "doesn't match its definition"; and
`\ecvpicture` has no `framed` key despite appearing in examples.

`lib/pdf.ts` now compiles from the **repo root** with `-output-directory` set to
a temp dir, so `\includegraphics{public/profile.jpg}` resolves. It builds both
documents and one failing does not stop the other.

### Where the downloads went

Moved out of the header link row into a **Download panel at the top of the CV
tab**, with the header keeping a single one-click `CV` link.

The reasoning: there are now four formats whose differences actually matter to
the reader — ATS PDF, Europass PDF, and both `.tex` sources. A slash-separated
row can carry a word each, and "CV / Europass / LaTeX" tells nobody which one
they want. Cards carry a label and a line of explanation. The CV tab is where
someone after the document already is, and the header link keeps the fast path
for a recruiter who just wants the PDF.

Which tab hosts the panel is `downloadsTab` in `cv.json`, so it can move without
a code change.

### Also

- `/europass.tex` route, matching `/cv.tex`.
- Saves now write `europass.tex` too, in the same single commit.
- The editor's LaTeX tab toggles between both documents, each generated live in
  the browser by the same code the server runs.
- CI builds both PDFs.

## 2026-08-27 — /edit made the real entry point

**Reported:** `http://localhost:3000/edit` stopped working.

**Cause:** my own doing. `/edit` was only ever a setup notice that 404s once
configured, and generating `.env.local` configured it — so the page vanished.
The editor was reachable *only* via the secret token URL, which meant no
memorable way in and a 404 whenever the token was not to hand. Two rounds of
friction in a row traced back to the same decision.

**Reconsidered.** The unguessable path was my default pick for an unanswered
question, and it was the wrong trade: it protected little beyond what a strong
password already does, while making the editor awkward to reach.

**Now:**
- `/edit` is the canonical entry point — sign-in form, then the editor.
- `ADMIN_PATH_TOKEN` is now **optional**: when set, `/edit/<token>` is an extra
  alias for the same gate. Unset simply turns the alias off.
- `ADMIN_PASSWORD` alone decides whether editing exists.
- Login, editor and setup screens all funnel through one `EditorGate`, so the
  signed-in / signed-out / unconfigured decision is made in exactly one place.
  The shared components moved from `app/edit/[token]/` up to `app/edit/`.

**Security consequence, handled:** a discoverable `/edit` will be found by
scanners, so the password is now doing all the work. Added a failed-attempt
throttle — 8 failures locks sign-in for 10 minutes — on top of the existing
constant-time comparison and uniform failure delay. It is in-memory, so it
resets on redeploy and is per serverless instance: a speed bump, not a real
limiter. Combined with the 20-character generated password that is proportionate
here, and a shared store would be the fix if it ever guarded more.

**Unchanged:** every save still re-checks the session server-side, because
Server Actions are POST endpoints reachable without the UI.

## 2026-08-27 — editor unreachable on Vercel; theme toggle added

**Reported:** `/edit/dev` does not work on the Vercel domain.

**Cause, not a bug:** `adminPathToken()` only falls back to `dev` when
`NODE_ENV === "development"`. On Vercel that is `production`, so the path does
not exist and 404s. That fallback must never apply to a public site — a
guessable path with the password `dev` would let anyone rewrite the CV.

**What was actually wrong:** the failure mode. An unconfigured deployment
answered every `/edit/*` URL with a bare 404, indistinguishable from a typo,
with nothing pointing at the real cause.

**Fixed:**
- New `/edit` setup page listing which admin variables are set or missing and
  what each does. It reports booleans only, never values, and 404s the moment
  the editor is configured — so a live site never advertises that it has one.
- `/edit/<anything>` now redirects to that page while unconfigured, instead of
  404ing. Once configured, unknown tokens 404 again as they should.
- Generated real credentials into `.env.local` (gitignored). Local editing now
  uses the same secret path as production rather than `dev`.

**Still needs you:** the variables must be added in the Vercel dashboard and the
project **redeployed** — env vars are bound at deploy time, so adding them does
nothing to the deployment already running. Without `GITHUB_TOKEN` and
`GITHUB_REPO` the live editor will load and preview but refuse to save.

### Theme toggle

Added a light/dark toggle, top right of every page and in the editor bar.

- Three states: no attribute follows the OS; `data-theme="light"` / `"dark"` is
  an explicit override that beats it.
- The button holds **no React state** — which icon shows is pure CSS off the
  attribute and the media query, so server and client markup match and there is
  no hydration mismatch.
- A tiny inline script in `<head>` applies the stored choice before first paint,
  otherwise every navigation flashes the OS theme first.
- Choice persists in `localStorage`, wrapped in try/catch for private browsing.

Side benefit: in light mode the featured-row highlight is now the template's
actual `#ffffd0`, which the dark palette had been muddying.

## 2026-08-27 (later still) — redesigned to match the jonbarron template, with tabs

**Asked:** design the site as it is in the reference repo; tabs in a top navbar
are fine.

**What the first pass got wrong:** it borrowed the fonts and link colours but
laid the content out as a flat CV list. The template's actual structure — a
two-column masthead, a slash-separated link row, publication rows with a media
column, and pale-yellow highlighting for standout work — was missing.

**Now:**
- **Masthead** — name and bio left (63%), circular portrait right (37%), exactly
  the template's split. With no photo set it collapses to the centred single
  column, so it looks deliberate either way.
- **Link row** — `Dhaka, Bangladesh / Email / Phone / Github / CV / LaTeX`,
  slash-separated. The PDF and `.tex` downloads moved here from their own
  buttons, which is where the template keeps them.
- **Tab navbar** — Projects · Experience · CV. Real prerendered URLs (`/`,
  `/experience`, `/cv`), not client state, so they are shareable and indexable.
- **Entry rows** — narrow left column for a thumbnail or the date, content
  right. Entries with neither run full width instead of leaving a hole.
- **Featured rows** — pale yellow (`#ffffd0`), the template's `bgcolor` trick.
  Applied to Jogajog and URC 2026; toggle per entry in the editor.

**New fields in cv.json** (all website-only — the `.tex` output is byte-identical
before and after this change, which was verified):
- `tabs: string[]` at the top level — navbar order.
- `tab` on sections — which navbar tab a section belongs to.
- `image` and `featured` on entries.

**Kept deliberately separate:** navbar order is its own list rather than being
read off section order. Section order drives `main_reordered.tex`, and the file
is named *reordered* for a reason — an early version of this change sorted
sections to put Projects first and would have silently reshuffled the PDF.

**Also:** the editor's preview pane renders the real navbar, but as buttons
rather than links — clicking a tab there must not navigate away and bin unsaved
edits.

## 2026-08-27 (later) — PDF is now the primary download

**Asked:** the download should be the compiled PDF of the CV, not the LaTeX source.

**Changed:**
- "Download CV (PDF)" is now the primary button; "LaTeX source" stays as a
  quieter secondary link.
- `lib/pdf.ts` — runs `pdflatex` on save and writes `public/main_reordered.pdf`.
  Best effort: if no TeX toolchain is present the save still succeeds and the
  previous PDF is left in place.
- `public/main_reordered.pdf` compiled into the tree, so the button works
  immediately rather than waiting for the first CI run.

**How the PDF stays current:** local edits compile on save; edits made on the
live site are compiled by the CI workflow on the commit (~2 min). Vercel cannot
compile LaTeX at request time, so those are the only two paths.

**Also fixed:** an earlier `npm install server-only` had silently rewritten the
`next` dependency from the exact `16.2.4` pin to `^16.3.3`, and installed 16.3.3.
Restored to exact `16.2.4`. The `package.json` diff is now only the added
`server-only` line.

## 2026-08-27 — CV site built from `main_reordered.tex`

### What was asked

Turn the Next.js scaffold into a CV website modelled on
[jonbarron.github.io](https://github.com/jonbarron/jonbarron.github.io), driven
by `main_reordered.tex`, with a secret edit link that updates **both** the
website and the LaTeX file, and a LaTeX download for visitors.

### Core decision: one source of truth

`content/cv.json` is now the only place CV content lives. Both outputs are
rendered from it:

```
content/cv.json ──┬── app/_components/cv-view.tsx ──> the website
                  └── lib/latex.ts ────────────────> main_reordered.tex ──> PDF (CI)
```

This is what makes "edit once, update both" true by construction rather than by
remembering to do it twice. The `.tex` cannot drift from the page.

### Decisions taken without an answer

Four questions were asked up front and went unanswered, so each default was
picked to be **reversible by environment variable** rather than baked in:

| Question | Default chosen | How to change it |
| --- | --- | --- |
| Where do saves go? | Auto-detect: disk in dev, GitHub commit in prod | Set / unset `GITHUB_TOKEN` + `GITHUB_REPO` |
| Compiled PDF? | `.tex` always; PDF via CI, button hidden until one exists | Delete `.github/workflows/build-cv.yml` to opt out |
| Profile photo? | Renders only if `profile.photo` is set | Photo field in the editor |
| Edit link protection | Secret path **and** password | `ADMIN_PATH_TOKEN`, `ADMIN_PASSWORD` |

None of these needs a code change to revisit.

### Built

**Content + generation**
- `content/cv.json` — the whole CV, transcribed from the original `.tex`.
- `lib/cv-types.ts` — the shape of it.
- `lib/latex-preamble.ts` — everything above `\begin{document}`, extracted
  verbatim by script so the regenerated file compiles identically. Only
  `pdftitle`, `pdfauthor` and the footer are dynamic.
- `lib/latex.ts` — cv.json → LaTeX body, emitting the same
  `twocolentry`/`onecolentry`/`highlights` environments as the original.
- `lib/markup.ts` — a three-marker dialect (`**bold**`, `*italic*`,
  `[label](url)`) that renders to HTML *and* LaTeX from one parse, plus LaTeX
  escaping for everything else.

**Website**
- `app/page.tsx`, `app/_components/cv-view.tsx` — the page.
- `app/globals.css` — jonbarron's stylesheet adapted: Lato, `#1772d0` link blue,
  `#f09228` hover, narrow centred measure. Rebuilt on CSS grid instead of nested
  tables, plus a dark palette and print rules the original does not have.
- `app/cv.tex/route.ts` — `/cv.tex`, regenerated per request, served as an
  attachment named `main_reordered.tex`.

**Editor** (`/edit/<ADMIN_PATH_TOKEN>`)
- Three tabs: Content, Preview (the real page component), LaTeX (the exact file
  that will be written, generated in the browser by the same module the server
  uses).
- Sections and entries can be reordered, hidden, added, deleted.
- `lib/auth.ts` — HMAC-signed httpOnly session cookie.
- `lib/cv-validate.ts` — coerces the save payload into a valid CV.
- `lib/store.ts` — filesystem or single-commit GitHub write.

**CI**
- `.github/workflows/build-cv.yml` — compiles the PDF on pushes touching
  `main_reordered.tex`, commits it to `public/`. Writes only a path that is not
  one of its triggers, so it cannot retrigger itself.

### Verified

- Generated `.tex` vs the original: same page count, **byte-identical extracted
  text**. Remaining source differences are cosmetic only (two editing comments
  dropped, regular indentation, one stray trailing `\vspace`, and two sections
  that used `0.15cm` where the rest used `0.2cm` now consistent).
- Typing `&` and `%` in the editor produced `\&` and `\%` in the `.tex` and the
  literal characters in the compiled PDF.
- Wrong password rejected; `/edit/<wrong-token>` returns 404.
- Save wrote both `content/cv.json` and `main_reordered.tex`.
- `npm run build` and `npm run lint` clean; no browser console errors.

### ⚠️ Note on `main_reordered.tex`

`main_reordered.tex` was **untracked in git** (the session-start status snapshot
predated the file). The end-to-end save test overwrote it with the generated
version, so the original hand-written file is not recoverable from the repo.

It has been restored from the session transcript as **`main_reordered.tex.orig`**,
which was compiled and confirmed to render identical text to the current
generated file. Diff the two if you want to see exactly what changed, then
delete the `.orig` once you are satisfied.

### Not done — waiting on you

- **Nothing is committed.** All changes sit in the working tree, as requested.
- **`npm install` added `server-only`** to `package.json` — it is in the diff.
- Env vars must be set on Vercel before the live editor can save: see the table
  in `README.md`.
- The CI workflow needs *Settings → Actions → General → Workflow permissions →
  Read and write*.
- No photo yet. Drop one in `public/` and set the editor's Photo field.
- The two Leadership bullet points in the CV say substantially the same thing
  twice — worth trimming one, but that is your content call, so it was
  transcribed as-is.

### Open questions still unanswered

The four questions above still have defaults rather than answers. The one most
worth deciding deliberately is **persistence**: as shipped, the deployed editor
cannot save until `GITHUB_TOKEN` and `GITHUB_REPO` are set, because Vercel's
filesystem is read-only.

# rafid-website

Personal CV site for MD. Rafid Khan, laid out after
[jonbarron.github.io](https://github.com/jonbarron/jonbarron.github.io) and
built on Next.js 16 (App Router).

The point of the setup: **`content/cv.json` is the only source of truth.** The
web page and `main_reordered.tex` are both rendered from it, so the LaTeX file a
visitor downloads can never drift from the page they just read.

```
content/cv.json ──┬── app/_components/cv-view.tsx ──> the website
                  └── lib/latex.ts ────────────────> main_reordered.tex ──> PDF (CI)
```

## Layout and tabs

The design follows the reference template: a two-column masthead (name and bio
left, circular portrait right), a slash-separated link row, publication-style
rows with a media column, Lato, and the `#1772d0` / `#f09228` link colours.

Sections are grouped into navbar tabs. Two things control this, and they are
deliberately independent:

- `tabs` at the top of `cv.json` — the navbar order, e.g.
  `["Projects", "Experience", "CV"]`. The first tab is served from `/`, the rest
  from `/<slug>`.
- `tab` on each section — which tab it belongs to. A section with no `tab` shows
  on the first one; a section whose `tab` is not in the list is appended.

**Section order in `cv.json` is not the navbar order.** Section order drives
`main_reordered.tex` and the CV's own deliberate sequence, so reordering
sections to suit the website would reshuffle your PDF. Change `tabs` instead.

Entries also take two website-only fields: `image` (a thumbnail path under
`/public`) and `featured` (the pale-yellow highlight). Neither appears in the
LaTeX.

## Editing

The editor is at **`/edit`**. It asks for a password, then gives you three tabs:

- **Content** — every field of the CV: profile, sections, entries, bullet
  points, skills, referees. Sections and entries can be reordered, hidden, added
  or deleted.
- **Preview** — the real page component, not a mock-up.
- **LaTeX** — the exact `main_reordered.tex` that will be written on save,
  generated in the browser by the same module the server uses.

Saving writes `content/cv.json` **and** regenerates `main_reordered.tex`.

### Formatting inside fields

Text fields accept three markers, which render to both HTML and LaTeX:

| You type | Website | LaTeX |
| --- | --- | --- |
| `**7th**` | **7th** | `\textbf{7th}` |
| `*BRACU Mongol-Tori*` | *BRACU Mongol-Tori* | `\textit{BRACU Mongol-Tori}` |
| `[Daily Star](https://…)` | link | `\href{https://…}{Daily Star}` |

Everything else is literal and escaped for the target — typing `&`, `%` or `_`
produces `\&`, `\%`, `\_` in the LaTeX rather than a document that fails to
compile.

## Where saves go

Decided by environment variables, not by code:

| Environment | Behaviour |
| --- | --- |
| `GITHUB_TOKEN` + `GITHUB_REPO` set | Commits both files to the repo in one commit via the Git Data API. Vercel redeploys; the live site updates in under a minute. **Use this on Vercel** — serverless filesystems are read-only. |
| Neither set | Writes both files to disk. This is the local `npm run dev` path: edit in the browser, then review the diff and commit yourself. |

## Setup

```bash
npm install
npm run dev          # http://localhost:3000
```

`.env.local` holds the real credentials for this project (gitignored).

`ADMIN_PASSWORD` is the gate — it alone decides whether editing exists. With it
unset, `/edit` serves a setup page naming the missing variables; in development
only, it also falls back to the password `dev` for convenience.

`ADMIN_PATH_TOKEN` is **optional**. Setting it adds a second, unguessable URL
for the same editor at `/edit/<token>`, which still demands the password. It is
extra obscurity, not the security boundary.

Sign-in locks for 10 minutes after 8 failed attempts. The counter is in-memory,
so it resets on redeploy and is per serverless instance — a speed bump on top of
a long password rather than a real rate limiter.

> **Environment variables are bound at deploy time.** After adding them in the
> Vercel dashboard you must redeploy — the running deployment will not pick
> them up.

## Light and dark

A toggle sits at the top right of every page and in the editor bar. It has three
states: with no explicit choice the page follows the operating system; clicking
sets `data-theme` on `<html>` and stores it in `localStorage`, overriding the OS
until changed. An inline script in `<head>` applies the stored value before the
first paint so navigating between tabs does not flash the wrong theme.

### Deploying to Vercel

Set these project environment variables:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | **Required.** Password for the editor at `/edit` |
| `ADMIN_PATH_TOKEN` | Optional. Adds an unguessable alias `/edit/<token>` |
| `ADMIN_SESSION_SECRET` | Optional; signs the session cookie. `openssl rand -hex 32` |
| `GITHUB_TOKEN` | Fine-grained PAT with **Contents: read and write** on this repo only |
| `GITHUB_REPO` | e.g. `reverseRAFID/rafid-website` |
| `GITHUB_BRANCH` | Defaults to `main` |

Without `GITHUB_TOKEN`/`GITHUB_REPO`, the deployed editor loads and previews but
reports that it cannot save.

## Downloads

Four formats, all generated from `content/cv.json`:

| Path | What it is |
| --- | --- |
| `/main_reordered.pdf` | The ATS-friendly CV. Single column, machine-readable. |
| `/europass.pdf` | The EU standard Europass layout. |
| `/cv.tex` | LaTeX source for the ATS CV. |
| `/europass.tex` | LaTeX source for the Europass CV, using the `europasscv` class. |

They live behind the **floating Download CV button** in the bottom-right corner,
present on every tab. Pressing it opens a menu listing each format with a line
explaining the difference; it closes on Escape, on a click outside, or on
picking one. The header link row also keeps a single `CV` link straight to the
ATS PDF.

PDFs only appear once compiled — before the first CI run they do not exist, and
the cards for them stay hidden rather than 404ing. The `.tex` routes are
generated per request and always work.

### The Europass XML is not the published Europass schema

`/europass.xml` is an HR-XML 3 / OAGIS 9 `<Candidate>` document, and both it and
`/europass.pdf` (which embeds it as `attachment.xml`) have been verified to
import at europass.europa.eu.

It is deliberately **not** the publicly documented Cedefop "Europass XML"
(SkillsPassport V3.x). That format is rejected by the site today — including
Europass's own published sample file — and there is no public XSD for the
current one. `lib/europass-candidate.ts` is therefore written against
`reference/europass-candidate-sample.xml`, which was exported from Europass
itself. Read `reference/README.md` before changing it; element order and a few
non-obviously-mandatory elements matter, and the only way to check a change is
to upload it.

### The Europass PDF is a remapping, not a restyle

Europass has a fixed set of headings, so several CV sections collapse into one
Europass block. Each section's `europass` field picks its block (`about`,
`work`, `education`, `skills`, `additional`), editable per section in the
editor. Blocks print in Europass's order whatever order the CV uses, and a
section with no value is left out of the export entirely.

### How the PDFs get built

Vercel has no TeX distribution, so PDFs are never compiled at request time.
Both documents are built in whichever of two places can compile them, running
the same `pdflatex` over the same generated `.tex`:

| Where you edited | What rebuilds the PDFs | Lag |
| --- | --- | --- |
| Locally (`npm run dev`) | `lib/pdf.ts` on save | immediate |
| The live site | `.github/workflows/build-cv.yml` on the commit | ~2 min |

If no local `pdflatex` exists the save still succeeds — it leaves the previous
PDFs alone and says so in the status message. If one document fails to compile
the other still gets built.

The workflow needs **Settings → Actions → General → Workflow permissions →
Read and write**. It writes only into `public/`, which is not one of its trigger
paths, so it cannot retrigger itself.

## Adding a photo

Drop the image in `public/` and set the editor's **Photo** field to its path
(e.g. `/profile.jpg`). The header switches from centered text-only to the
two-column layout with a circular portrait. Clear the field to switch back.

## Layout

| Path | Purpose |
| --- | --- |
| `content/cv.json` | The CV. Single source of truth. |
| `lib/cv-types.ts` | Shape of that file. |
| `lib/markup.ts` | The `**bold**` / `*italic*` / `[link]()` dialect, and LaTeX escaping. |
| `lib/latex.ts` | cv.json → LaTeX body. |
| `lib/latex-preamble.ts` | The original preamble, verbatim. Regenerate only if the preamble itself must change. |
| `lib/cv-validate.ts` | Coerces untrusted save payloads into a valid CV. |
| `lib/store.ts` | The filesystem / GitHub save backends. |
| `lib/pdf.ts` | Compiles the PDF on save where a local TeX toolchain exists. |
| `lib/tabs.ts` | Groups sections into navbar tabs. |
| `lib/latex-europass.ts` | cv.json → Europass LaTeX. |
| `lib/downloads.ts` | The download formats on offer. |
| `app/[tab]/page.tsx` | One prerendered page per tab. |
| `lib/auth.ts` | Signed-cookie session for the editor. |
| `app/_components/cv-view.tsx` | The page body, shared by the site and the editor preview. |
| `app/edit/` | The editor, its gate, and its Server Actions. |

## Notes on the LaTeX

`lib/latex-preamble.ts` holds everything above `\begin{document}` exactly as it
was in the original hand-written file, so the generated document compiles with
the same packages and looks identical. Only three spots are dynamic: `pdftitle`,
`pdfauthor`, and the page footer, all fed from the profile name.

The generated body differs from the original hand-written one only in ways that
do not change the rendered output: two editing comments are dropped, indentation
is regular, one stray trailing `\vspace` is gone, and two sections that used
`\vspace{0.15cm}` where the rest used `0.2cm` are now consistent. The compiled
PDF has the same page count and byte-identical extracted text.

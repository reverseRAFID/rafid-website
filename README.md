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

The editor lives at an unguessable path: `/edit/<ADMIN_PATH_TOKEN>`. It asks
for a password, then gives you three tabs:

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

In development the editor defaults to `/edit/dev` with password `dev` when no
admin variables are set. In production, an unset `ADMIN_PATH_TOKEN` means the
editor exists at no URL at all — the route 404s.

Copy `.env.example` to `.env.local` and fill it in to use real values locally.

### Deploying to Vercel

Set these project environment variables:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PATH_TOKEN` | Secret path segment. `openssl rand -hex 16` |
| `ADMIN_PASSWORD` | Password for the editor |
| `ADMIN_SESSION_SECRET` | Optional; signs the session cookie. `openssl rand -hex 32` |
| `GITHUB_TOKEN` | Fine-grained PAT with **Contents: read and write** on this repo only |
| `GITHUB_REPO` | e.g. `reverseRAFID/rafid-website` |
| `GITHUB_BRANCH` | Defaults to `main` |

Without `GITHUB_TOKEN`/`GITHUB_REPO`, the deployed editor loads and previews but
reports that it cannot save.

## Downloads

The visitor-facing download is the **compiled PDF**. The `.tex` sits beside it as
a quieter secondary link.

- `/main_reordered.pdf` — the primary "Download CV (PDF)" button.
- `/cv.tex` — "LaTeX source". Regenerated from `content/cv.json` per request and
  served as an attachment named `main_reordered.tex`.

### How the PDF gets built

Vercel has no TeX distribution, so the PDF is never compiled at request time.
It is produced in whichever of two places actually can compile it, both running
the same `pdflatex` over the same generated `.tex`:

| Where you edited | What rebuilds the PDF | Lag |
| --- | --- | --- |
| Locally (`npm run dev`) | `lib/pdf.ts` runs `pdflatex` on save and writes `public/main_reordered.pdf` | immediate |
| The live site | `.github/workflows/build-cv.yml` compiles on the commit and pushes the PDF | ~2 min |

If no local `pdflatex` exists the save still succeeds — it just leaves the
previous PDF alone and says so in the status message.

The workflow needs **Settings → Actions → General → Workflow permissions →
Read and write**. It writes only `public/main_reordered.pdf`, which is not one
of its trigger paths, so it cannot retrigger itself.

The PDF button is hidden if no PDF exists, so it never 404s.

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
| `app/[tab]/page.tsx` | One prerendered page per tab. |
| `lib/auth.ts` | Signed-cookie session for the editor. |
| `app/_components/cv-view.tsx` | The page body, shared by the site and the editor preview. |
| `app/edit/[token]/` | The editor and its Server Actions. |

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

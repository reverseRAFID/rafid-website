# Project log

Running record of what was built, why, and what is still open.
Newest entries at the top.

---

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

# Reference files

`europass-candidate-sample.xml` was produced by europass.europa.eu itself: a
profile was created there, exported as a Europass CV, and this XML was extracted
from inside the resulting PDF (Europass embeds it as `attachment.xml`).

It is kept because the format is **not publicly specified** — the published
Cedefop "Europass XML" schemas (V3.x) are a different, now-rejected format, and
there is no downloadable XSD for the current one. This file is the only reliable
description of what europass.europa.eu accepts, so `lib/europass-candidate.ts`
is written to match it element for element.

If Europass changes its format, re-export from the site and diff against this.

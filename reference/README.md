# Reference files

## `europass-xsd/` — the published Europass V3.0 schema

Downloaded from the [Interoperable Europe release page](https://interoperable-europe.ec.europa.eu/collection/employment-and-working-conditions/solution/europass-xml-schema-v30/releases).
`lib/europass-skillspassport.ts` is validated against these:

```bash
xmllint --noout --nonet --schema reference/europass-xsd/EuropassSchema_V3.0-rc7.xsd europass.xml
```

Three official files were downloadable. Everything else here is a **local stub**,
because the schema cannot otherwise be compiled at all:

- The official schema `include`s and `import`s eight sub-schemas from
  `http://europass.cedefop.europa.eu/xml/resources/`. That host no longer serves
  any of them — every path returns the Europass website's HTML. They are not
  mirrored on Interoperable Europe either.
- Each stub is clearly marked and replaces a closed code list (countries,
  languages, ISCO, NACE, ISCED, EQF, driving licences, address formats) with a
  free `xsd:string`.
- **Consequence:** validation checks structure, element order, cardinality and
  datatypes, but not membership of those code lists.

`EuropassPrintingPreferences_V3.0-rc7.xsd` also carries a genuine defect in the
published file — a pattern facet with an unmatched `)`, which makes the schema
fail to compile in any conforming processor. The stray character is removed
locally and the change is noted in a comment at the top of that file.

## `europass-candidate-sample.xml` — what europass.europa.eu actually accepts

Produced by europass.europa.eu itself: a profile was created there, exported as a
Europass CV, and this XML extracted from inside the resulting PDF, where Europass
embeds it as `attachment.xml`.

It is kept because that format is **not publicly specified**. It is an HR-XML 3 /
OAGIS 9 `<Candidate>` document, unrelated to the V3.0 schema above, and there is
no downloadable XSD for it. `lib/europass-candidate.ts` is written to match this
file element for element.

If Europass changes its format, re-export from the site and diff against this.

## Which file is which

| Generator | Output | Status |
| --- | --- | --- |
| `lib/europass-skillspassport.ts` | `europass.xml` | Conforms to the published V3.0 schema. **Rejected by europass.europa.eu** — it answers HTTP 410 "old format … not supported anymore", including for Europass's own published sample. |
| `lib/europass-candidate.ts` | `europass-profile.xml` | Not publicly documented. **Verified importing** at europass.europa.eu (HTTP 200). |

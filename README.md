# Zotero Collection TSV Exporter

A Zotero plugin that exports collection metadata to a TSV file.

Compatible with Zotero 9.

## What it exports

The TSV includes:

- Item key
- Title
- Translated title
- PMID
- PMCID
- Date
- Authors
- Journal
- ISSN
- DOI
- Abstract
- Automatic tags
- Notes
- Attachments
- Collections
- `影响因子`
- `5年影响因子`
- `JCR分区`

The impact-factor fields are read from Zotero item `Extra` data that has already been collected by the Green Frog plugin. This exporter does not fetch journal metrics itself.

## How to use

1. Right-click a collection in Zotero's collection tree.
2. Choose `Export current collection TSV` or `Export current collection and subcollections TSV`.
3. Set the output TSV path in plugin preferences, or leave it blank to write to your home directory.

## Build

```sh
npm install
npm run build
```

## Notes

- `Export current collection TSV` exports only the selected collection.
- `Export current collection and subcollections TSV` exports the selected collection and all descendants.
- `Collections` in the TSV always reflects the item's actual assigned collections.

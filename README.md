# Zotero Collection TSV Exporter

A Zotero plugin that exports collection metadata to a TSV file.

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

1. Open the plugin preferences in Zotero.
2. Set the target collection name.
3. Set the output TSV path, or leave it blank to write to your home directory.
4. Click `Export now`.

You can also right-click a collection in Zotero's collection tree and use:

- `Export current collection TSV`
- `Export current collection and subcollections TSV`

## Build

```sh
npm install
npm run build
```

## Notes

- `Export current collection TSV` exports only the selected collection.
- `Export current collection and subcollections TSV` exports the selected collection and all descendants.
- `Collections` in the TSV always reflects the item's actual assigned collections.

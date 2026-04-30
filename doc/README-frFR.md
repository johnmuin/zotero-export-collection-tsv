# Exportateur TSV pour collections Zotero

Ce plugin Zotero exporte les métadonnées d'une collection vers un fichier TSV.

## Champs exportés

Le TSV contient :

- ItemKey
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

Les champs liés à l'impact factor proviennent des données déjà collectées et écrites dans le champ `Extra` des items Zotero par le plugin Green Frog. Cet exporteur ne récupère pas lui-même ces métriques.

## Utilisation

1. Ouvrez les préférences du plugin dans Zotero.
2. Renseignez le nom de la collection cible.
3. Renseignez le chemin du fichier TSV, ou laissez vide pour écrire dans votre dossier personnel.
4. Cliquez sur `Export now`.

Vous pouvez aussi faire un clic droit sur une collection dans l'arborescence Zotero et utiliser :

- `Export current collection TSV`
- `Export current collection and subcollections TSV`

## Build

```sh
npm install
npm run build
```

## Notes

- `Export current collection TSV` exporte uniquement la collection sélectionnée.
- `Export current collection and subcollections TSV` exporte la collection sélectionnée et tous ses sous-niveaux.
- La colonne `Collections` reflète toujours toutes les collections réelles de l'item.

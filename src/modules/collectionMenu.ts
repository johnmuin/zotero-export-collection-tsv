import { exportCollectionMetadata } from "./exportCollection";
import { getString } from "../utils/locale";

export function registerCollectionMenus() {
  ztoolkit.Menu.register("collection", {
    tag: "menuitem",
    id: "zotero-collectionmenu-export-current",
    label: getString("menu-export-current"),
    commandListener: () => {
      void exportSelectedCollection(false).catch((error) => {
        ztoolkit.log(error);
      });
    },
    isHidden: () => !getSelectedCollection(),
  });

  ztoolkit.Menu.register("collection", {
    tag: "menuitem",
    id: "zotero-collectionmenu-export-current-with-subcollections",
    label: getString("menu-export-current-with-subcollections"),
    commandListener: () => {
      void exportSelectedCollection(true).catch((error) => {
        ztoolkit.log(error);
      });
    },
    isHidden: () => !getSelectedCollection(),
  });
}

async function exportSelectedCollection(includeSubcollections: boolean) {
  const collection = getSelectedCollection();
  if (!collection) {
    throw new Error(getString("export-target-empty"));
  }

  await exportCollectionMetadata({
    targetCollectionID: collection.id,
    includeSubcollections,
  });
}

function getSelectedCollection() {
  const zoteroPane = ztoolkit.getGlobal("ZoteroPane") as _ZoteroTypes.ZoteroPane;
  return zoteroPane.getSelectedCollection();
}

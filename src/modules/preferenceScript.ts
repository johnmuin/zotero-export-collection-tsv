import { config } from "../../package.json";
import { exportCollectionMetadata } from "./exportCollection";
import { getString } from "../utils/locale";
import { getPref } from "../utils/prefs";

export async function registerPrefsScripts(_window: Window) {
  addon.data.prefs = {
    window: _window,
  };
  bindPrefEvents();
}

function bindPrefEvents() {
  addon.data
    .prefs!.window.document?.querySelector(
      `#zotero-prefpane-${config.addonRef}-export`,
    )
    ?.addEventListener("command", async () => {
      const targetCollection = String(getPref("targetCollection") || "").trim();
      const outputPath = String(getPref("outputPath") || "").trim();
      const includeSubcollections = Boolean(
        getPref("includeSubcollections"),
      );

      try {
        const result = await exportCollectionMetadata({
          targetCollection,
          outputPath,
          includeSubcollections,
        });
        addon.data.prefs!.window.alert(
          getString("export-finished", {
            args: { count: result.count, path: result.path },
          }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        addon.data.prefs!.window.alert(message);
      }
    });
}

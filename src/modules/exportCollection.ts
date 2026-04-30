import { config } from "../../package.json";
import { getString } from "../utils/locale";
import { getPref } from "../utils/prefs";

type ExportOptions = {
  targetCollectionID?: number;
  targetCollection?: string;
  outputPath?: string;
  includeSubcollections?: boolean;
};

type CollectionLike = Zotero.Collection & {
  getChildItems: () => Promise<Array<Zotero.Item>>;
};

export async function exportCollectionMetadata(options: ExportOptions = {}) {
  const targetCollectionID = options.targetCollectionID;
  const configuredCollectionName = (options.targetCollection ?? "").trim();
  if (!targetCollectionID && !configuredCollectionName) {
    throw new Error(getString("export-target-empty"));
  }

  const outputPath = (
    options.outputPath ?? String(getPref("outputPath") || "")
  ).trim();
  const includeSubcollections =
    options.includeSubcollections ?? Boolean(getPref("includeSubcollections"));

  const popupWin = new ztoolkit.ProgressWindow(config.addonName, {
    closeOnClick: true,
    closeTime: -1,
  })
    .createLine({
      text: getString("export-starting"),
      type: "default",
      progress: 0,
    })
    .show();

  try {
    const targetCollection = targetCollectionID
      ? findCollectionByID(targetCollectionID)
      : findCollectionByName(configuredCollectionName);
    if (!targetCollection) {
      throw new Error(
        getString("export-target-not-found", {
          args: { name: configuredCollectionName },
        }),
      );
    }
    const targetCollectionName = targetCollection.name || configuredCollectionName;

    const collections = includeSubcollections
      ? [targetCollection, ...getDescendantCollections(targetCollection.id)]
      : [targetCollection];

    const itemMap = new Map<number, Zotero.Item>();
    for (const collection of collections) {
      const childItems = await collection.getChildItems();
      for (const item of childItems) {
        if (item.isRegularItem()) {
          itemMap.set(item.id, item);
        }
      }
    }

    const rows: string[] = [buildHeader()];
    for (const item of itemMap.values()) {
      rows.push(buildRow(item));
    }

    const finalOutputFile = resolveOutputFile(outputPath, targetCollectionName);
    await Zotero.File.putContentsAsync(finalOutputFile, rows.join("\n"));

    popupWin.changeLine({
      progress: 100,
      text: getString("export-finished", {
        args: { count: itemMap.size, path: finalOutputFile.path },
      }),
    });
    popupWin.startCloseTimer(5000);

    return { count: itemMap.size, path: finalOutputFile.path };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    popupWin.changeLine({
      progress: 100,
      text: getString("export-failed", { args: { message } }),
      type: "error",
    });
    popupWin.startCloseTimer(8000);
    throw error;
  }
}

function findCollectionByName(name: string) {
  const collections = Zotero.Collections.getByLibrary(
    Zotero.Libraries.userLibraryID,
  ) as Array<CollectionLike>;
  return findCollection(collections, name);
}

function findCollectionByID(collectionID: number) {
  const collection = Zotero.Collections.get(collectionID) as CollectionLike | undefined;
  return collection || null;
}

function findCollection(
  collections: Array<CollectionLike>,
  name: string,
): CollectionLike | null {
  for (const collection of collections) {
    if (collection.name === name) {
      return collection;
    }
    const children = Zotero.Collections.getByParent(
      collection.id,
    ) as Array<CollectionLike>;
    const found: CollectionLike | null = findCollection(children, name);
    if (found) {
      return found;
    }
  }
  return null;
}

function getDescendantCollections(parentID: number): Array<CollectionLike> {
  const children = Zotero.Collections.getByParent(
    parentID,
  ) as Array<CollectionLike>;
  const result: Array<CollectionLike> = [];
  for (const child of children) {
    result.push(child);
    result.push(...getDescendantCollections(child.id));
  }
  return result;
}

function buildHeader() {
  return [
    "ItemKey",
    "标题",
    "翻译标题",
    "PMID",
    "PMCID",
    "发表日期",
    "作者",
    "期刊",
    "ISSN",
    "DOI",
    "摘要",
    "自动标签",
    "笔记",
    "File Attachments",
    "所属分类",
    "影响因子",
    "5年影响因子",
    "JCR分区",
  ].join("\t");
}

function buildRow(item: Zotero.Item) {
  const extra = item.getField("extra") || "";
  const [titleTrans, ifValue, if5Value, jcrValue] = parseExtra(extra);
  const fields = [
    item.key,
    item.getField("title") || "",
    titleTrans,
    item.getField("PMID") || "",
    item.getField("PMCID") || "",
    item.getField("date") || "",
    getAuthors(item),
    item.getField("publicationTitle") || "",
    item.getField("ISSN") || "",
    item.getField("DOI") || "",
    item.getField("abstractNote") || "",
    getAutoTags(item),
    getNotes(item),
    getAttachments(item),
    getCollectionNames(item).join("; "),
    ifValue,
    if5Value,
    jcrValue,
  ];
  return fields.map(escapeTsvCell).join("\t");
}

function getAuthors(item: Zotero.Item) {
  try {
    const json = item.toJSON() as { creators?: Array<Record<string, any>> };
    const creators = json.creators || [];
    const authors = creators
      .filter((creator) => creator.creatorType === "author")
      .map((creator) => {
        if (creator.firstName && creator.lastName) {
          return `${creator.firstName} ${creator.lastName}`.trim();
        }
        return creator.name || "";
      })
      .filter(Boolean);
    return authors.join("; ");
  } catch (error) {
    return `ERROR: ${error instanceof Error ? error.message : String(error)}`;
  }
}

function getAutoTags(item: Zotero.Item) {
  return item
    .getTags()
    .filter((tag) => tag.type === 1)
    .map((tag) => tag.tag)
    .join("; ");
}

function getNotes(item: Zotero.Item) {
  const noteIDs = item.getNotes();
  if (!noteIDs.length) {
    return "";
  }
  const notes = Zotero.Items.get(noteIDs) as Array<Zotero.Item>;
  return notes
    .map((note) => note?.getNote?.() || "")
    .map(stripHtml)
    .filter(Boolean)
    .join("\n---\n");
}

function getAttachments(item: Zotero.Item) {
  const attachmentIDs = item.getAttachments();
  if (!attachmentIDs.length) {
    return "";
  }
  const attachments = Zotero.Items.get(attachmentIDs) as Array<Zotero.Item>;
  return attachments
    .map((attachment) => {
      if (!attachment) {
        return "";
      }
      const title =
        attachment.getField("title") || attachment.getDisplayTitle?.() || "";
      const contentType = attachment.getField("contentType") || "";
      return title + (contentType ? ` [${contentType}]` : "");
    })
    .filter(Boolean)
    .join("; ");
}

function getCollectionNames(item: Zotero.Item) {
  return item
    .getCollections()
    .map((collectionID) => {
      const collection = Zotero.Collections.get(collectionID) as
        | CollectionLike
        | undefined;
      return collection?.name || "";
    })
    .filter(Boolean);
}

function parseExtra(extra: string) {
  let titleTrans = "";
  let ifValue = "";
  let if5Value = "";
  let jcrValue = "";

  for (const line of extra.split("\n")) {
    const trimmed = line.trim();
    if (
      trimmed.startsWith("titleTranslation:") ||
      trimmed.startsWith("titleTranslation：")
    ) {
      titleTrans = trimmed.replace(/^titleTranslation[:：]\s*/, "");
    } else if (trimmed.startsWith("影响因子:") || trimmed.startsWith("影响因子：")) {
      ifValue = trimmed.replace(/^影响因子[:：]\s*/, "");
    } else if (
      trimmed.startsWith("5年影响因子:") ||
      trimmed.startsWith("5年影响因子：")
    ) {
      if5Value = trimmed.replace(/^5年影响因子[:：]\s*/, "");
    } else if (trimmed.startsWith("JCR分区:") || trimmed.startsWith("JCR分区：")) {
      jcrValue = trimmed.replace(/^JCR分区[:：]\s*/, "");
    }
  }

  return [titleTrans, ifValue, if5Value, jcrValue];
}

function stripHtml(value: string) {
  return value.replace(/<[^>]*>/g, "").trim();
}

function escapeTsvCell(value: unknown) {
  return String(value ?? "").replace(/\t/g, " ").replace(/\r?\n/g, " ");
}

function sanitizeFileName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "_").trim() || "collection";
}

function resolveOutputFile(rawOutputPath: string, collectionName: string) {
  const homeDir = getHomeDir();
  const safeName = sanitizeFileName(collectionName);
  const defaultFileName = `${safeName}_metadata.tsv`;
  const normalized = rawOutputPath.trim();

  if (!normalized) {
    const file = homeDir.clone();
    file.append(defaultFileName);
    return file;
  }

  if (PathUtils.isAbsolute(normalized)) {
    return makeFile(PathUtils.normalize(normalized));
  }

  const file = homeDir.clone();
  for (const part of normalized.split(/[\\/]+/).filter(Boolean)) {
    file.append(part);
  }
  return file;
}

function makeFile(path: string) {
  return Zotero.File.pathToFile(path);
}

function getHomeDir() {
  const fileUtils = ztoolkit.getGlobal("FileUtils") as
    | { getDir?: (key: string, pathArray: string[]) => nsIFile }
    | undefined;
  const homeDir = fileUtils?.getDir?.("Home", []);
  if (homeDir) {
    return homeDir;
  }

  const os = ztoolkit.getGlobal("OS") as
    | { Constants?: { Path?: { homeDir?: string; profileDir?: string; tmpDir?: string } } }
    | undefined;
  const fallbackPath =
    os?.Constants?.Path?.homeDir ||
    os?.Constants?.Path?.profileDir ||
    os?.Constants?.Path?.tmpDir ||
    PathUtils.tempDir;
  return Zotero.File.pathToFile(fallbackPath);
}

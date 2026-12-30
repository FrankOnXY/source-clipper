import { applyBackup, parseBackup } from "./backup.mjs";
import { editSelection } from "./bulk.mjs";
import { parseLinkList, planMerge, planReviewedImport, reviewLinkList } from "./import-list.mjs";
import { normalizeSource, SOURCE_LIMIT } from "./sources.mjs";

import { normalizeRecord, readStoredSources } from "./records.mjs";

export const STORE_KEY = "sources";

export async function handleSourcesRequest(message, storage) {
  const { [STORE_KEY]: stored = [] } = await storage.get(STORE_KEY);
  const sources = readStoredSources(stored);
  switch (message?.type) {
    case "list":
      return { sources };
    case "save": {
      const captured = normalizeSource(message.url, message.title);
      const source = normalizeRecord({ ...captured, savedAt: new Date().toISOString() });
      if (sources.some((item) => item.url === source.url)) {
        return { sources, saved: false };
      }
      if (sources.length >= SOURCE_LIMIT) {
        throw new Error("The list holds up to 500 sources. Remove one to add another.");
      }
      const next = [source, ...sources];
      await storage.set({ [STORE_KEY]: next });
      return { sources: next, saved: true };
    }
    case "update": {
      const index = sources.findIndex((source) => source.url === message.url);
      if (index === -1) throw new Error("This source is no longer in the list.");
      const updated = normalizeRecord({
        ...sources[index],
        title: message.title ?? sources[index].title,
        tags: message.tags ?? sources[index].tags,
        note: message.note ?? sources[index].note,
        stage: message.stage ?? sources[index].stage,
        pinned: message.pinned ?? sources[index].pinned,
      });
      const previous = sources[index];
      const next = sources.with(index, updated);
      if (JSON.stringify(previous) !== JSON.stringify(updated)) {
        await storage.set({ [STORE_KEY]: next });
      }
      return { sources: next, updated };
    }
    case "bulk-edit": {
      const result = editSelection(sources, message.urls, message.edit);
      if (result.changed) await storage.set({ [STORE_KEY]: result.sources });
      return result;
    }
    case "remove": {
      const index = sources.findIndex((source) => source.url === message.url);
      if (index === -1) return { sources, removed: null };
      const next = sources.toSpliced(index, 1);
      await storage.set({ [STORE_KEY]: next });
      return { sources: next, removed: sources[index], index };
    }
    case "restore": {
      const restored = normalizeRecord(message.source);
      if (sources.some((source) => source.url === restored.url)) return { sources, restored: false };
      if (sources.length >= SOURCE_LIMIT) throw new Error("The list holds up to 500 sources.");
      const index = Number.isInteger(message.index) ? Math.max(0, Math.min(message.index, sources.length)) : 0;
      const next = sources.toSpliced(index, 0, restored);
      await storage.set({ [STORE_KEY]: next });
      return { sources: next, restored: true };
    }
    case "review-links":
      return reviewLinkList(sources, message.text);
    case "import-reviewed-links": {
      const { added, skipped, omitted } = planReviewedImport(sources, message);
      const savedAt = new Date().toISOString();
      const records = added.map((source) => normalizeRecord({ ...source, savedAt }));
      const next = [...records, ...sources];
      await storage.set({ [STORE_KEY]: next });
      return { sources: next, added: records.length, skipped, omitted };
    }
    case "preview-links": {
      const { added, skipped } = planMerge(sources, parseLinkList(message.text));
      return { added: added.length, skipped, fits: sources.length + added.length <= SOURCE_LIMIT };
    }
    case "merge-backup":
    case "undo-backup": {
      const result = applyBackup(sources, message, message.type === "undo-backup");
      await storage.set({ [STORE_KEY]: result.sources });
      return result;
    }
    case "import":
    case "import-links": {
      const candidates = message.type === "import"
        ? parseBackup(message.text)
        : parseLinkList(message.text).map((source) => normalizeRecord({
          ...source, savedAt: new Date().toISOString(),
        }));
      const { added, skipped } = planMerge(sources, candidates);
      if (sources.length + added.length > SOURCE_LIMIT) {
        throw new Error("This import would exceed the 500-source limit.");
      }
      const next = [...added, ...sources];
      if (added.length) await storage.set({ [STORE_KEY]: next });
      return { sources: next, added: added.length, skipped };
    }
    default:
      throw new Error("Unknown source action.");
  }
}

export function createRequestQueue(storage) {
  let queue = Promise.resolve();
  return (message) => {
    const operation = queue.then(() => handleSourcesRequest(message, storage));
    queue = operation.catch(() => {});
    return operation;
  };
}

if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  const enqueue = createRequestQueue(chrome.storage.local);
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return false;
    enqueue(message).then(
      (result) => sendResponse(result),
      (error) => sendResponse({ error: error.message }),
    );
    return true;
  });
}

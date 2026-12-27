import { parseBackup } from "./backup.mjs";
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
    case "import": {
      const candidates = parseBackup(message.text);
      const known = new Set(sources.map((source) => source.url));
      const added = [];
      for (const source of candidates) {
        if (known.has(source.url)) continue;
        known.add(source.url);
        added.push(source);
      }
      if (sources.length + added.length > SOURCE_LIMIT) {
        throw new Error("This backup would exceed the 500-source limit.");
      }
      const next = [...added, ...sources];
      if (added.length) await storage.set({ [STORE_KEY]: next });
      return { sources: next, added: added.length, skipped: candidates.length - added.length };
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

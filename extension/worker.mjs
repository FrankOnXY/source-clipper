import { normalizeSource } from "./sources.mjs";

export const STORE_KEY = "sources";
const LIMIT = 500;

export function handleSourcesRequest(message, storage) {
  return applyRequest(message, storage);
}

async function applyRequest(message, storage) {
  const { [STORE_KEY]: stored = [] } = await storage.get(STORE_KEY);
  const sources = Array.isArray(stored) ? stored : [];
  switch (message?.type) {
    case "list":
      return { sources };
    case "save": {
      const source = normalizeSource(message.url, message.title);
      if (sources.some((item) => item.url === source.url)) {
        return { sources, saved: false };
      }
      if (sources.length >= LIMIT) {
        throw new Error("The list holds up to 500 sources. Remove one to add another.");
      }
      const next = [source, ...sources];
      await storage.set({ [STORE_KEY]: next });
      return { sources: next, saved: true };
    }
    case "remove": {
      const next = sources.filter((item) => item.url !== message.url);
      await storage.set({ [STORE_KEY]: next });
      return { sources: next };
    }
    default:
      throw new Error("Unknown source action.");
  }
}

if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  let queue = Promise.resolve();
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id) return false;
    const operation = queue.then(() => applyRequest(message, chrome.storage.local));
    queue = operation.then(() => {}, () => {});
    operation.then(
      (result) => sendResponse(result),
      (error) => sendResponse({ error: error.message }),
    );
    return true;
  });
}

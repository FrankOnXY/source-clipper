import { normalizeSource, SOURCE_LIMIT } from "./sources.mjs";

const MAX_LINK_LIST_LENGTH = 500 * 8192;

export function parseLinkList(text) {
  if (typeof text !== "string") throw new Error("Paste a text list of HTTP or HTTPS links.");
  if (text.length > MAX_LINK_LIST_LENGTH) throw new Error("This link list is too large.");
  const candidates = [];
  for (const [index, raw] of text.replace(/^\uFEFF/u, "").split(/\r\n|\r|\n/u).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (candidates.length >= SOURCE_LIMIT) throw new Error("Paste at most 500 links at once.");
    try {
      const citation = /^\s*[-*+]\s+\[((?:\\.|[^\\\]])*)\]\(<([^<>]+)>\)$/u.exec(line);
      if (citation) {
        const title = citation[1].replace(/\\([\\[\]*_`<>~&])/gu, "$1");
        candidates.push(normalizeSource(citation[2], title));
      } else {
        candidates.push(normalizeSource(line));
      }
    } catch (error) {
      throw new Error("Line " + (index + 1) + ": " + error.message, { cause: error });
    }
  }
  if (!candidates.length) throw new Error("Paste at least one HTTP or HTTPS link.");
  return candidates;
}


export function planMerge(sources, candidates) {
  const known = new Set(sources.map((source) => source.url));
  const added = [];
  for (const source of candidates) {
    if (known.has(source.url)) continue;
    known.add(source.url);
    added.push(source);
  }
  return { added, skipped: candidates.length - added.length };
}

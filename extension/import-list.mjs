import { normalizeSource, SOURCE_LIMIT } from "./sources.mjs";

const MAX_LINK_LIST_LENGTH = 500 * 8192;

function parseRows(text) {
  if (typeof text !== "string") throw new Error("Paste a text list of HTTP or HTTPS links.");
  if (text.length > MAX_LINK_LIST_LENGTH) throw new Error("This link list is too large.");
  const rows = [];
  for (const [index, raw] of text.replace(/^\uFEFF/u, "").split(/\r\n|\r|\n/u).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (rows.length >= SOURCE_LIMIT) throw new Error("Paste at most 500 links at once.");
    const number = index + 1;
    try {
      const citation = /^\s*[-*+]\s+\[((?:\\.|[^\\\]])*)\]\(<([^<>]+)>\)$/u.exec(line);
      if (citation) {
        const title = citation[1].replace(/\\([\\[\]*_`<>~&])/gu, "$1");
        rows.push({ line: number, source: normalizeSource(citation[2], title) });
      } else {
        rows.push({ line: number, source: normalizeSource(line) });
      }
    } catch (error) {
      rows.push({ line: number, error: error.message });
    }
  }
  if (!rows.length) throw new Error("Paste at least one HTTP or HTTPS link.");
  return rows;
}

export function parseLinkList(text) {
  return parseRows(text).map((row) => {
    if (row.error) throw new Error("Line " + row.line + ": " + row.error);
    return row.source;
  });
}

export function reviewLinkList(sources, text) {
  const saved = new Set(sources.map((source) => source.url));
  const seen = new Map();
  const rows = parseRows(text).map((row) => {
    if (row.error) return { ...row, kind: "invalid" };
    const url = row.source.url;
    if (saved.has(url)) return { ...row, kind: "saved" };
    if (seen.has(url)) return { ...row, kind: "repeat", firstLine: seen.get(url) };
    seen.set(url, row.line);
    return { ...row, kind: "new" };
  });
  return { rows, available: SOURCE_LIMIT - sources.length };
}

// Rebuild the plan inside the serialized worker request. Only records parsed
// from the original paste can enter storage, even if the review is out of date.
export function planReviewedImport(sources, { text, reviewed, selected }) {
  const { rows, available } = reviewLinkList(sources, text);
  if (rows.some((row) => row.kind === "invalid")) throw new Error("Fix all invalid lines before importing.");
  const fresh = rows.filter((row) => row.kind === "new");
  if (!Array.isArray(reviewed) || reviewed.length !== fresh.length || fresh.some(({ line, source }, i) =>
    line !== reviewed[i]?.line || source.url !== reviewed[i]?.source?.url || source.title !== reviewed[i]?.source?.title)) {
    throw new Error("The list changed. Check links again.");
  }
  if (!Array.isArray(selected) || !selected.length) throw new Error("Select at least one new link.");
  const lines = new Set(selected);
  const added = fresh.filter((row) => lines.has(row.line)).map((row) => row.source);
  if (added.length !== selected.length) throw new Error("Invalid selection. Check links again.");
  if (added.length > available) throw new Error("This import would exceed the 500-source limit.");
  return { added, skipped: rows.length - fresh.length, omitted: fresh.length - added.length };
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

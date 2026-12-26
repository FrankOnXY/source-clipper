import { normalizeSource } from "./sources.mjs";

const tagLimit = 12;
const tagLength = 32;

export function normalizeTags(values) {
  if (!Array.isArray(values) || values.some((value) => typeof value !== "string")) {
    throw new Error("Tags must be a list of text values.");
  }
  const tags = new Map();
  for (const value of values) {
    const tag = value.trim().replace(/\s+/gu, " ").normalize("NFC");
    if (!tag) continue;
    if (Array.from(tag).length > tagLength) throw new Error("Each tag can be at most 32 characters.");
    const key = tag.toLowerCase();
    if (!tags.has(key)) tags.set(key, tag);
    if (tags.size > tagLimit) throw new Error("A source can have at most 12 tags.");
  }
  return [...tags.values()];
}

function normalizeNote(value) {
  if (typeof value !== "string") throw new Error("A note must be text.");
  const note = value.replace(/\r\n?/gu, "\n").trim();
  if (Array.from(note).length > 2000) throw new Error("Notes can be at most 2000 characters.");
  return note;
}

export function normalizeRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error("Each source must be an object.");
  }
  const source = normalizeSource(record.url, record.title);
  return {
    ...source,
    tags: normalizeTags(record.tags ?? []),
    note: normalizeNote(record.note ?? ""),
  };
}

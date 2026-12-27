import { normalizeSource } from "./sources.mjs";

export const SOURCE_STAGES = Object.freeze(["saved", "reading", "done"]);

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
  const source = normalizeSource(record.url, record.title, Infinity);
  return {
    ...source,
    tags: normalizeTags(record.tags ?? []),
    note: normalizeNote(record.note ?? ""),
    savedAt: normalizeDate(record.savedAt),
    ...readingStage(record.stage),
    ...pinnedFlag(record.pinned),
  };
}

function normalizeDate(value) {
  if (value == null) return null;
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(value)) {
    throw new Error("Saved dates must use UTC ISO timestamps.");
  }
  const date = new Date(value);
  if (Number.isNaN(date.valueOf()) || date.toISOString() !== value) {
    throw new Error("Invalid saved date.");
  }
  return value;
}


export function readStoredSources(value) {
  if (!Array.isArray(value)) throw new Error("The saved collection could not be read.");
  return value.map(normalizeRecord);
}


function readingStage(value) {
  if (value == null || value === "saved") return {};
  if (!SOURCE_STAGES.includes(value)) throw new Error("Invalid source reading status.");
  return { stage: value };
}

function pinnedFlag(value) {
  if (value == null || value === false) return {};
  if (value !== true) throw new Error("Pinned must be a boolean.");
  return { pinned: true };
}

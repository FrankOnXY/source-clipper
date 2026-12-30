import { normalizeRecord, readStoredSources, SOURCE_STAGES } from "./records.mjs";
import { SOURCE_LIMIT } from "./sources.mjs";

const FORMAT = "source-clipper";
export const MAX_BACKUP_BYTES = 16 * 1024 * 1024;

export function exportBackup(sources) {
  return JSON.stringify({ format: FORMAT, version: 1, sources }, null, 2) + "\n";
}

export function parseBackup(text) {
  if (typeof text !== "string") throw new Error("Choose a JSON text file.");
  if (new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) {
    throw new Error("Backup files can be at most 16 MiB.");
  }
  let backup;
  try {
    backup = JSON.parse(text.replace(/^\uFEFF/u, ""));
  } catch {
    throw new Error("The file does not contain valid JSON.");
  }
  if (backup?.format !== FORMAT || backup.version !== 1 || !Array.isArray(backup.sources)) {
    throw new Error("Choose a Source Clipper version 1 JSON backup.");
  }
  if (backup.sources.length > SOURCE_LIMIT) {
    throw new Error("A backup can contain at most 500 sources.");
  }
  return backup.sources.map((source, index) => {
    try {
      if (typeof source?.title !== "string") throw new Error("A text title is required.");
      return normalizeRecord(source);
    } catch (error) {
      throw new Error("Backup source " + (index + 1) + " is invalid. " + error.message, { cause: error });
    }
  });
}

// A repeat import should not duplicate an entire previously appended note.
function combine(local, incoming) {
  const note = incoming.note;
  const append = note && !("\n\n" + local.note + "\n\n").includes("\n\n" + note + "\n\n");
  const progress = (record) => SOURCE_STAGES.indexOf(record.stage ?? "saved");
  return normalizeRecord({
    ...local,
    tags: [...local.tags, ...incoming.tags],
    note: append ? [local.note, note].filter(Boolean).join("\n\n") : local.note,
    stage: progress(incoming) > progress(local) ? incoming.stage : local.stage,
    pinned: local.pinned || incoming.pinned,
  });
}

export function reviewBackup(sources, text) {
  const existing = new Map(sources.map((record) => [record.url, record]));
  if (existing.size !== sources.length) throw new Error("Resolve duplicate URLs in the saved collection before merging.");
  const seen = new Map();
  const rows = parseBackup(text).map((incoming, index) => {
    const row = { number: index + 1, incoming };
    const first = seen.get(incoming.url);
    if (first) return { ...row, kind: "repeat", first: first.number, local: first.incoming };
    seen.set(incoming.url, row);
    const local = existing.get(incoming.url);
    if (!local) return { ...row, kind: "new" };
    try {
      const combined = combine(local, incoming);
      const kind = sameRecordData(local, combined) ? "kept" : "combine";
      return { ...row, local, combined, kind };
    } catch (error) {
      // The records are valid separately but their union may exceed a field limit.
      return { ...row, local, kind: "blocked", reason: error.message };
    }
  });
  return { rows, available: SOURCE_LIMIT - sources.length };
}

export function sameRecordData(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

// Both directions replay the selected operation from the validated original
// records. An undo can only restore the exact state preceding this merge.
export function applyBackup(sources, { text, before, selected }, undo = false) {
  if (!Array.isArray(before) || before.length > SOURCE_LIMIT) throw new Error("Invalid backup review.");
  const previous = readStoredSources(before);
  if (!undo && !sameRecordData(previous, sources)) throw new Error("Collection changed. Review the backup again.");
  if (!Array.isArray(selected) || !selected.length) throw new Error("Select at least one backup entry.");
  const { rows, available } = reviewBackup(previous, text);
  const choices = new Set(selected);
  const additions = [];
  const updates = new Map();
  for (const row of rows) {
    if (!choices.has(row.number)) continue;
    if (row.kind === "new") additions.push(row.incoming);
    if (row.kind === "combine") updates.set(row.incoming.url, row.combined);
  }
  if (additions.length + updates.size !== selected.length) throw new Error("Invalid backup selection.");
  if (additions.length > available) throw new Error("This import would exceed the 500-source limit.");
  const next = [...additions, ...previous.map((record) => updates.get(record.url) ?? record)];
  if (undo) {
    if (!sameRecordData(next, sources)) throw new Error("Collection changed. This merge can no longer be undone.");
    return { sources: previous };
  }
  return { sources: next, added: additions.length, combined: updates.size, skipped: rows.length - selected.length };
}

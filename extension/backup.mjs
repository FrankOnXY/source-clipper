import { normalizeRecord } from "./records.mjs";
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

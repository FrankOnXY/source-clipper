import { normalizeRecord, normalizeTags, SOURCE_STAGES } from "./records.mjs";
import { SOURCE_LIMIT } from "./sources.mjs";

export function editSelection(sources, urls, edit) {
  if (!Array.isArray(urls) || !urls.length || urls.length > SOURCE_LIMIT ||
      urls.some((url) => typeof url !== "string")) {
    throw new Error("Select between 1 and 500 saved sources.");
  }
  const apply = selectionEdit(edit);
  const selected = new Set(urls);
  let found = 0;
  let changed = 0;
  const next = sources.map((source) => {
    if (!selected.has(source.url)) return source;
    found++;
    const updated = apply(source);
    if (JSON.stringify(updated) === JSON.stringify(source)) return source;
    changed++;
    return updated;
  });
  return { sources: next, changed, unchanged: found - changed, missing: selected.size - found };
}

function selectionEdit(edit) {
  if (edit?.kind === "stage" && SOURCE_STAGES.includes(edit.value)) {
    return (source) => normalizeRecord({ ...source, stage: edit.value });
  }
  if (edit?.kind === "pinned" && typeof edit.value === "boolean") {
    return (source) => normalizeRecord({ ...source, pinned: edit.value });
  }
  if (edit?.kind === "tag") {
    const [tag] = normalizeTags([edit.value]);
    if (!tag) throw new Error("Enter a tag.");
    return (source) => normalizeRecord({ ...source, tags: [...source.tags, tag] });
  }
  throw new Error("Choose a valid selection edit.");
}

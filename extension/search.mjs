function fold(value) {
  return value.normalize("NFC").toLowerCase();
}

export function searchSources(sources, query, tag = "", stage = "") {
  const words = fold(query.trim()).split(/\s+/u).filter(Boolean);
  const tagKey = fold(tag);
  return sources.filter((source) => {
    if (stage && (source.stage ?? "saved") !== stage) return false;
    const tags = source.tags ?? [];
    if (tagKey && !tags.some((tag) => fold(tag) === tagKey)) return false;
    const text = fold([source.title, source.url, source.note ?? "", ...tags].join(" "));
    return words.every((word) => text.includes(word));
  });
}

export function listTags(sources) {
  const tags = new Map();
  for (const source of sources) {
    for (const tag of source.tags ?? []) {
      const key = fold(tag);
      if (!tags.has(key)) tags.set(key, tag);
    }
  }
  return [...tags.values()].sort((left, right) => left.localeCompare(right));
}

export function sortSources(sources, order) {
  if (order === "pinned") {
    return [...sources].sort((left, right) => Number(Boolean(right.pinned)) - Number(Boolean(left.pinned)));
  }
  if (order === "oldest") return [...sources].reverse();
  if (order === "title") return [...sources].sort((left, right) => left.title.localeCompare(right.title));
  if (order === "domain") {
    return [...sources].sort((left, right) => {
      const hosts = new URL(left.url).hostname.localeCompare(new URL(right.url).hostname);
      return hosts || left.title.localeCompare(right.title);
    });
  }
  return sources;
}

export function exportSources(sources, results, selection, order) {
  if (!selection.size) return results;
  return sortSources(sources.filter((source) => selection.has(source.url)), order);
}

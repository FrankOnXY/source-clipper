function fold(value) {
  return value.normalize("NFC").toLowerCase();
}

export function searchSources(sources, query, tag = "") {
  const words = fold(query.trim()).split(/\s+/u).filter(Boolean);
  const tagKey = fold(tag);
  return sources.filter((source) => {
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

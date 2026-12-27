const SORT_KEY = "preferredSort";
const sorts = new Set(["newest", "oldest", "title", "domain", "pinned"]);

export async function readSort(storage) {
  const { [SORT_KEY]: preference } = await storage.get(SORT_KEY);
  return sorts.has(preference) ? preference : "newest";
}

export async function rememberSort(storage, order) {
  if (!sorts.has(order)) throw new Error("Unknown sort order.");
  await storage.set({ [SORT_KEY]: order });
}

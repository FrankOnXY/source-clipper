// Keep the selection keyed by URL. A filter changes the rows, never the set.
export function selectRows(selection, rows, checked) {
  for (const { url } of rows) {
    if (checked) selection.add(url);
    else selection.delete(url);
  }
}

export function selectRange(selection, rows, anchor, target, checked) {
  const end = rows.findIndex((item) => item.url === target);
  if (end < 0) return;
  const start = rows.findIndex((item) => item.url === anchor);
  const range = start < 0
    ? [rows[end]]
    : rows.slice(Math.min(start, end), Math.max(start, end) + 1);
  selectRows(selection, range, checked);
}

export function selectionCounts(selection, rows) {
  const visible = rows.filter((item) => selection.has(item.url)).length;
  return { visible, hidden: selection.size - visible, remaining: rows.length - visible };
}

export function selectionLabel(selection, rows) {
  const { hidden } = selectionCounts(selection, rows);
  return selection.size + " selected" + (hidden ? " · " + hidden + " hidden by filters" : "");
}

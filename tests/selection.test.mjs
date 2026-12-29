import assert from "node:assert/strict";
import test from "node:test";
import { exportSources, searchSources, sortSources } from "../extension/search.mjs";
import { selectRange, selectRows, selectionCounts, selectionLabel } from "../extension/selection.mjs";

const sources = ["Delta", "Charlie", "Bravo", "Alpha"].map((title, index) => ({
  title,
  url: "https://example.org/" + index,
  tags: [index % 2 ? "News" : "Research"],
  stage: index < 2 ? "reading" : "done",
}));
const [a, b, c, d] = sources;

test("selecting and deselecting results leaves filtered-out URLs intact", () => {
  const selected = new Set([b.url]);
  const rows = searchSources(sources, "", "Research");
  selectRows(selected, rows, true);
  selectRows(selected, rows, true);
  assert.deepEqual(selected, new Set([a.url, b.url, c.url]));
  assert.deepEqual(selectionCounts(selected, rows), { visible: 2, hidden: 1, remaining: 0 });
  selectRows(selected, rows, false);
  assert.deepEqual(selected, new Set([b.url]));
  assert.deepEqual(selectionCounts(selected, rows), { visible: 0, hidden: 1, remaining: 2 });
  assert.equal(selectionLabel(selected, rows), "1 selected · 1 hidden by filters");
});

test("the selected-only view includes sources hidden by every filter in sort order", () => {
  const selected = new Set([a.url, c.url, b.url]);
  const rows = searchSources(sources, "Alpha", "News", "done");
  assert.deepEqual(rows, [d]);
  assert.equal(selectionLabel(selected, rows), "3 selected · 3 hidden by filters");
  const review = exportSources(sources, [], selected, "title");
  assert.deepEqual(review, [c, b, a]);
  assert.equal(selectionLabel(selected, review), "3 selected");
  assert.deepEqual(exportSources(sources, rows, selected, "title"), review);
});

test("a range follows visible sort order in either direction", () => {
  const rows = sortSources(sources, "title");
  const selected = new Set([a.url]);
  selectRange(selected, rows, d.url, b.url, true);
  assert.deepEqual(selected, new Set(sources.map((source) => source.url)));
  selectRange(selected, rows, b.url, d.url, false);
  assert.deepEqual(selected, new Set([a.url]));
  selectRange(selected, [b, d], b.url, d.url, true);
  assert.deepEqual(selected, new Set([a.url, b.url, d.url]));
});

test("an unavailable anchor falls back to one row and a missing target is ignored", () => {
  const selected = new Set();
  selectRange(selected, [a, b], d.url, b.url, true);
  selectRange(selected, [a, b], b.url, d.url, true);
  assert.deepEqual(selected, new Set([b.url]));
  selectRange(selected, [a, b], undefined, b.url, false);
  assert.equal(selected.size, 0);
});

test("empty results keep selected sources available for export", () => {
  const selected = new Set([a.url]);
  assert.deepEqual(selectionCounts(selected, []), { visible: 0, hidden: 1, remaining: 0 });
  assert.deepEqual(exportSources(sources, [], selected, "newest"), [a]);
  selectRows(selected, [], false);
  assert.deepEqual(selected, new Set([a.url]));
  selected.clear();
  assert.deepEqual(exportSources(sources, [c, d], selected, "newest"), [c, d]);
});

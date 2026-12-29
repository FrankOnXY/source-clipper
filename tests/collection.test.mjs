import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup, parseBackup } from "../extension/backup.mjs";
import { normalizeRecord, normalizeTags } from "../extension/records.mjs";
import { exportSources, listTags, searchSources, sortSources } from "../extension/search.mjs";

const old = { url: "https://example.org/", title: "Archive" };
const record = {
  url: "https://sample.org/report",
  title: "Report",
  tags: ["Climate", "Climate DATA"],
  note: 'Check the author\nand methodology.',
  savedAt: "2026-06-01T12:00:00.000Z",
};

test("default metadata keeps pre-upgrade collections readable", () => {
  assert.deepEqual(normalizeRecord(old), { ...old, tags: [], note: "", savedAt: null });
});

test("normalizes tag spacing, casing duplicates and canonically equivalent input", () => {
  assert.deepEqual(normalizeTags(["  Climate   Data ", "climate data", "Cafe\u0301", "Café", ""]), [
    "Climate Data", "Café",
  ]);
  assert.throws(() => normalizeTags(["a".repeat(33)]), /32 characters/u);
  assert.throws(() => normalizeTags(Array.from({ length: 13 }, (_, index) => "tag" + index)), /12 tags/u);
});

test("rejects invalid saved dates and non-text notes", () => {
  assert.throws(() => normalizeRecord({ ...old, note: 13 }), /note must be text/u);
  assert.throws(() => normalizeRecord({ ...old, savedAt: "2026-02-30T00:00:00.000Z" }), /Invalid saved date/u);
});

test("search matches multiple words across fields, with optional tag filter", () => {
  const sources = [record, old];
  assert.deepEqual(searchSources(sources, "Sample methodology", "climate"), [record]);
  assert.deepEqual(searchSources(sources, "Archive", "Climate"), []);
  assert.deepEqual(listTags([record, { ...old, tags: ["climate"] }]), ["Climate", "Climate DATA"]);
});

test("sorting does not mutate the saved order", () => {
  const sources = [record, old];
  assert.deepEqual(sortSources(sources, "title"), [old, record]);
  assert.deepEqual(sortSources(sources, "domain"), [old, record]);
  assert.deepEqual(sortSources(sources, "oldest"), [old, record]);
  assert.deepEqual(sources, [record, old]);
});

test("backup round-trip preserves all research fields", () => {
  assert.deepEqual(parseBackup(exportBackup([record, old])), [record, normalizeRecord(old)]);
});

test("invalid entries are reported by number before import", () => {
  const backup = exportBackup([record, { title: "Local file", url: "file:///tmp/fixture.txt" }]);
  assert.throws(() => parseBackup(backup), /Backup source 2 is invalid/u);
  assert.throws(() => parseBackup('{"format":"source-clipper","version":2,"sources":[]}'), /version 1/u);
});

test("selection persists across filters and follows the chosen export ordering", () => {
  const sources = [record, old];
  const visible = [record];
  assert.deepEqual(exportSources(sources, visible, new Set(), "newest"), visible);
  assert.deepEqual(exportSources(sources, visible, new Set([old.url]), "newest"), [old]);
  assert.deepEqual(exportSources(sources, visible, new Set([old.url, record.url]), "title"), [old, record]);
});

test("rejects truncated or over-capacity backups before normalizing entries", () => {
  assert.throws(() => parseBackup('{"format":'), /valid JSON/u);
  assert.throws(() => parseBackup(exportBackup(Array(501).fill(null))), /at most 500 sources/u);
  assert.throws(() => parseBackup(exportBackup([old, null])), /Backup source 2 is invalid/u);
});

test("rejects invalid record and field types before saving", () => {
  assert.throws(() => normalizeRecord(null), /must be an object/u);
  assert.throws(() => normalizeRecord({ ...old, tags: ["A", 1] }), /list of text/u);
  assert.throws(() => normalizeRecord({ ...old, savedAt: "2026-06-01" }), /UTC ISO/u);
  assert.throws(() => normalizeRecord({ ...old, stage: "unknown" }), /reading status/u);
  assert.throws(() => normalizeRecord({ ...old, pinned: "true" }), /boolean/u);
});

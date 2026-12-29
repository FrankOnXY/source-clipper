import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup, parseBackup } from "../extension/backup.mjs";
import { planMerge, parseLinkList } from "../extension/import-list.mjs";
import { normalizeRecord } from "../extension/records.mjs";
import { searchSources, sortSources } from "../extension/search.mjs";
import { formatSources, MAX_URL_LENGTH } from "../extension/sources.mjs";
import { createRequestQueue } from "../extension/worker.mjs";

const url = "https://example.com/research";
const saved = normalizeRecord({ url, title: "Research" });

test("reads a UTF-8 backup containing a BOM and preserves workflow fields", () => {
  const source = { ...saved, stage: "reading", pinned: true };
  assert.deepEqual(parseBackup("\uFEFF" + exportBackup([source])), [source]);
  assert.throws(() => parseBackup({}), /JSON text/u);
});

test("legacy long URLs survive in-place upgrade and JSON restore but cannot be pasted", async () => {
  const legacy = { url: url.padEnd(MAX_URL_LENGTH + 1, "a"), title: "Legacy article" };
  let storage = { sources: [legacy] };
  const enqueue = createRequestQueue({
    async get() { return storage; },
    async set(next) { storage = next; },
  });
  const { sources } = await enqueue({ type: "list" });
  assert.equal(sources[0].url, legacy.url);
  const backup = exportBackup(sources);
  storage = { sources: [] };
  for (const format of ["urls", "markdown"]) {
    const text = formatSources(sources, format);
    await assert.rejects(enqueue({ type: "import-links", text }), /Line 1: .*8192/u);
    assert.deepEqual(storage.sources, []);
  }
  const restored = await enqueue({ type: "import", text: backup });
  assert.equal(restored.added, 1);
  assert.deepEqual(storage.sources, sources);
});

test("searches existing and tagged entries by reading status", () => {
  const finished = normalizeRecord({ url: "https://example.org/report", title: "Report", stage: "done", tags: ["Field"] });
  assert.deepEqual(searchSources([saved, finished], "", "", "saved"), [saved]);
  assert.deepEqual(searchSources([saved, finished], "report", "field", "done"), [finished]);
  assert.deepEqual(searchSources([saved, finished], "report", "field", "reading"), []);
});

test("pinned-first sorting keeps the relative order of equivalent sources", () => {
  const active = [{ ...saved, url: url + "/third" }, { ...saved, url: url + "/fourth" }];
  const pinned = [{ ...saved, url: url + "/first", pinned: true }, { ...saved, url: url + "/second", pinned: true }];
  const rows = [active[0], pinned[0], active[1], pinned[1]];
  assert.deepEqual(sortSources(rows, "pinned"), [...pinned, ...active]);
  assert.equal(rows[0], active[0]);
});

test("pasted citations round-trip escaped titles and normalized URLs", () => {
  const original = { ...saved, title: "A [literal] _title_ & more" };
  const citation = formatSources([original], "markdown");
  assert.deepEqual(parseLinkList("# Notes\r\n\r\n" + citation + "\r\n"), [{ url, title: original.title }]);
  assert.throws(() => parseLinkList(url + "\nnot-a-url"), /Line 2/u);
});

test("merge counts both existing and repeated pasted sources", () => {
  const fresh = parseLinkList("https://example.com/new?utm_source=sample\nhttps://example.com/new\n" + url);
  const result = planMerge([saved], fresh);
  assert.equal(result.added.length, 1);
  assert.equal(result.added[0].url, "https://example.com/new");
  assert.equal(result.skipped, 2);
});

test("corrupt local storage stays intact if a save is attempted", async () => {
  const original = { sources: { invalid: true } };
  const enqueue = createRequestQueue({
    async get() { return original; },
    async set() { assert.fail("Invalid collection must not be replaced."); },
  });
  await assert.rejects(enqueue({ type: "save", url, title: "Test" }), /could not be read/u);
  assert.deepEqual(original.sources, { invalid: true });
});

test("a preview performs no writes and a partial edit retains all untouched fields", async () => {
  const entry = { ...saved, tags: ["Audit"], note: "Keep", pinned: true };
  let state = { sources: [entry] };
  let writes = 0;
  const enqueue = createRequestQueue({
    async get() { return state; },
    async set(next) { state = next; writes++; },
  });
  assert.deepEqual(await enqueue({ type: "preview-links", text: url }), { added: 0, skipped: 1, fits: true });
  await enqueue({ type: "update", url, title: "Research" });
  assert.equal(writes, 0);
  await enqueue({ type: "update", url, stage: "reading" });
  assert.equal(writes, 1);
  assert.deepEqual(state.sources, [{ ...entry, stage: "reading" }]);
});

test("TSV flattens row breaks and includes the research workflow columns", () => {
  const source = { ...saved, title: "=formula", note: "line 1\tline 2\nline 3", stage: "done", pinned: true };
  const [header, row] = formatSources([source], "tsv").split("\n");
  assert.deepEqual(header.split("\t").slice(-2), ["Stage", "Pinned"]);
  assert.deepEqual(row.split("\t"), ["'=formula", url, "", "line 1 line 2 line 3", "", "done", "yes"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup } from "../extension/backup.mjs";
import { STORE_KEY, createRequestQueue } from "../extension/worker.mjs";

const url = "https://example.org/article";
const capture = { type: "save", url, title: "Original" };
const edit = { type: "update", url, title: "Changed", tags: ["Research"], note: "Quotation pending." };

function storage(initial = []) {
  let sources = initial;
  let writes = 0;
  const enqueue = createRequestQueue({
    async get() { return { [STORE_KEY]: sources }; },
    async set(data) { sources = data[STORE_KEY]; writes++; },
  });
  return { enqueue, writes: () => writes };
}

test("concurrent saves and edits are serialized and preserve capture time", async () => {
  const { enqueue, writes } = storage();
  const [result, duplicate, next] = await Promise.all([enqueue(capture), enqueue(capture), enqueue(edit)]);
  assert.equal(result.saved, true);
  assert.equal(duplicate.saved, false);
  assert.equal(next.updated.savedAt, result.sources[0].savedAt);
  assert.equal(next.updated.url, url);
  assert.equal(next.updated.note, edit.note);
  assert.equal(writes(), 2);
});

test("undo preserves saved metadata and existing order", async () => {
  const { enqueue } = storage();
  await enqueue(capture);
  await enqueue(edit);
  await enqueue({ type: "save", title: "Other", url: "https://example.org/other" });
  const { removed, index } = await enqueue({ type: "remove", url });
  const result = await enqueue({ type: "restore", source: removed, index });
  assert.deepEqual(result.sources[1], removed);
  assert.equal(result.sources[1].title, edit.title);
});

test("failed imports leave storage unchanged and subsequent requests work", async () => {
  const { enqueue, writes } = storage();
  await enqueue(capture);
  const bad = exportBackup([{ title: "OK", url: "https://sample.org" }, { title: "Bad", url: "file:///bad" }]);
  await assert.rejects(enqueue({ type: "import", text: bad }), /Backup source 2/u);
  assert.equal(writes(), 1);
  assert.equal((await enqueue({ type: "list" })).sources.length, 1);
});

test("merge skips duplicate URLs and preserves locally edited data", async () => {
  const { enqueue } = storage();
  await enqueue(capture);
  await enqueue(edit);
  const text = exportBackup([
    { url: url + "?utm_source=backup", title: "Imported duplicate" },
    { url: "https://example.org/other", title: "New" },
    { url: "https://example.org/other", title: "Second duplicate" },
  ]);
  const restored = await enqueue({ type: "import", text });
  assert.equal(restored.added, 1);
  assert.equal(restored.skipped, 2);
  assert.equal(restored.sources[1].title, edit.title);
});

test("over-capacity import fails before making any writes", async () => {
  const full = Array.from({ length: 500 }, (_, index) => ({
    url: "https://example.org/" + index, title: String(index),
  }));
  const { enqueue, writes } = storage(full);
  const text = exportBackup([{ url, title: capture.title }]);
  await assert.rejects(enqueue({ type: "import", text }), /500-source limit/u);
  assert.equal(writes(), 0);
});

test("bulk edit preserves unrelated records and reports changed, unchanged and missing sources", async () => {
  const sources = [
    { url: "https://example.org/one", title: "One", tags: ["Existing"], stage: "done" },
    { url: "https://example.org/two", title: "Two", note: "Keep my note" },
    { url: "https://example.org/three", title: "Three", pinned: true },
  ];
  const { enqueue, writes } = storage(sources);
  const result = await enqueue({
    type: "bulk-edit",
    urls: [sources[0].url, sources[1].url, sources[1].url, "https://example.org/missing"],
    edit: { kind: "stage", value: "done" },
  });
  assert.deepEqual([result.changed, result.unchanged, result.missing], [1, 1, 1]);
  assert.equal(result.sources[1].note, "Keep my note");
  assert.equal(result.sources[2].stage, undefined);
  assert.equal(result.sources[2].pinned, true);
  assert.equal(writes(), 1);
});

test("bulk tag validation leaves all selected sources intact if one is full", async () => {
  const sources = [
    { url: "https://example.org/free", title: "Free" },
    { url: "https://example.org/full", title: "Full", tags: Array.from({ length: 12 }, (_, n) => "Tag " + n) },
  ];
  const { enqueue, writes } = storage(sources);
  await assert.rejects(enqueue({
    type: "bulk-edit", urls: sources.map((source) => source.url), edit: { kind: "tag", value: "New" },
  }), /at most 12/u);
  assert.equal(writes(), 0);
  const result = await enqueue({ type: "list" });
  assert.deepEqual(result.sources[0].tags, []);
  assert.equal(result.sources[1].tags.length, 12);
});

test("pasting links records each unique source once and a repeated import makes no writes", async () => {
  const { enqueue, writes } = storage();
  const request = { type: "import-links", text: url + "\n" + url + "?utm_source=news" };
  const first = await enqueue(request);
  assert.deepEqual([first.added, first.skipped], [1, 1]);
  assert.equal(first.sources[0].url, url);
  assert.ok(Number.isFinite(Date.parse(first.sources[0].savedAt)));
  const repeat = await enqueue(request);
  assert.deepEqual([repeat.added, repeat.skipped], [0, 2]);
  assert.deepEqual(repeat.sources, first.sources);
  assert.equal(writes(), 1);
});

test("bulk pinning is idempotent and rejects invalid operations without writing", async () => {
  const { enqueue, writes } = storage();
  await enqueue(capture);
  const pin = { type: "bulk-edit", urls: [url], edit: { kind: "pinned", value: true } };
  const pinned = await enqueue(pin);
  assert.equal(pinned.sources[0].pinned, true);
  assert.equal((await enqueue(pin)).unchanged, 1);
  await assert.rejects(enqueue({ ...pin, urls: [] }), /Select between/u);
  await assert.rejects(enqueue({ ...pin, edit: { kind: "pinned", value: "yes" } }), /valid selection edit/u);
  await assert.rejects(enqueue({ ...pin, edit: { kind: "tag", value: " " } }), /Enter a tag/u);
  assert.deepEqual((await enqueue({ type: "list" })).sources, pinned.sources);
  assert.equal(writes(), 2);
});

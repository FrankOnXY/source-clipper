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

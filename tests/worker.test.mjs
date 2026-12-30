import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup, reviewBackup } from "../extension/backup.mjs";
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

const first = "https://example.org/first";
const second = "https://example.org/second";
const third = "https://example.org/third";
function importSelection(text, rows, selected) {
  return { type: "import-reviewed-links", text, reviewed: rows.filter((row) => row.kind === "new"), selected };
}

test("review reports every error, normalized duplicate and original line without writing", async () => {
  const { enqueue, writes } = storage([{ url, title: "Existing" }]);
  const text = [
    "\uFEFF# Reading", "", "- [A title](<" + first + "?utm_source=a>)", first, "not valid", url + "?fbclid=b",
    "https://name:secret@example.org/", "https://example.org/" + "x".repeat(8193),
  ].join("\r\n");
  const { rows, available } = await enqueue({ type: "review-links", text });
  assert.equal(available, 499);
  assert.deepEqual(rows.map((row) => [row.line, row.kind]), [
    [3, "new"], [4, "repeat"], [5, "invalid"], [6, "saved"], [7, "invalid"], [8, "invalid"],
  ]);
  assert.deepEqual(rows[0].source, { title: "A title", url: first });
  assert.equal(rows[1].firstLine, 3);
  assert.match(rows[4].error, /credentials/u);
  assert.match(rows[5].error, /8192/u);
  assert.doesNotMatch(JSON.stringify(rows), /secret|utm_source|fbclid/u);
  await assert.rejects(enqueue(importSelection(text, rows, [3])), /Fix all invalid/u);
  assert.equal(writes(), 0);
});

test("review enforces input bounds before any selection", async () => {
  const { enqueue, writes } = storage();
  for (const text of [undefined, "# comment only", "x".repeat(500 * 8192 + 1), (first + "\n").repeat(501)]) {
    await assert.rejects(enqueue({ type: "review-links", text }), /Paste|too large/u);
  }
  const { rows } = await enqueue({ type: "review-links", text: (first + "\n").repeat(500) });
  assert.equal(rows.length, 500);
  assert.equal(rows.at(-1).firstLine, 1);
  assert.equal(writes(), 0);
});

test("reviewed import writes selected records once in source order and preserves saved notes", async () => {
  const { enqueue, writes } = storage([{ url, note: "Keep me" }]);
  const text = [first, url, first, second, third].join("\r");
  const { rows } = await enqueue({ type: "review-links", text });
  const result = await enqueue(importSelection(text, rows, [5, 1]));
  assert.deepEqual([result.added, result.skipped, result.omitted], [2, 2, 1]);
  assert.deepEqual(result.sources.map((source) => source.url), [first, third, url]);
  assert.equal(result.sources.at(-1).note, "Keep me");
  assert.ok(result.sources[0].savedAt);
  assert.equal(result.sources[1].savedAt, result.sources[0].savedAt);
  assert.equal(writes(), 1);
});

test("mismatched previews and empty, repeated, saved or unknown selections cannot write", async () => {
  const { enqueue, writes } = storage([{ url }]);
  const text = [first, first, url].join("\n");
  const { rows } = await enqueue({ type: "review-links", text });
  const message = importSelection(text, rows, [1]);
  for (const selected of [undefined, [], [1, 1], [2], [3], [4], ["1"]]) {
    await assert.rejects(enqueue({ ...message, selected }), /Select|selection/u);
  }
  for (const change of [
    { reviewed: null }, { reviewed: [null] }, { text: second }, { text: "- [Changed](<" + first + ">)" },
  ]) {
    await assert.rejects(enqueue({ ...message, ...change }), /Check links again/u);
  }
  assert.equal(writes(), 0);
});

test("a concurrent save invalidates stale choices without silently changing the import", async () => {
  const { enqueue, writes } = storage();
  const text = first + "\n" + second;
  const { rows } = await enqueue({ type: "review-links", text });
  const save = enqueue({ type: "save", url: second });
  await assert.rejects(enqueue(importSelection(text, rows, [1, 2])), /Check links again/u);
  await save;
  assert.equal(writes(), 1);
  assert.deepEqual((await enqueue({ type: "list" })).sources.map((item) => item.url), [second]);
});

test("selection must fit the current collection even after an unrelated save", async () => {
  const { enqueue, writes } = storage(Array.from({ length: 498 }, (_, i) => ({ url: url + "/" + i })));
  const text = first + "\n" + second;
  const { rows, available } = await enqueue({ type: "review-links", text });
  assert.equal(available, 2);
  await enqueue({ type: "save", url: third });
  await assert.rejects(enqueue(importSelection(text, rows, [1, 2])), /500-source/u);
  assert.equal(writes(), 1);
  const reviewed = await enqueue({ type: "review-links", text });
  assert.equal(reviewed.available, 1);
  const result = await enqueue(importSelection(text, reviewed.rows, [2]));
  assert.equal(result.sources.length, 500);
  assert.equal(result.sources[0].url, second);
  assert.equal((await enqueue({ type: "review-links", text })).available, 0);
  assert.equal(writes(), 2);
});

const saved = {
  url, title: "My source", savedAt: "2026-01-01T01:02:03.004Z", tags: ["Reading"],
  note: "A local note.", stage: "reading",
};
const richer = {
  url: url + "?utm_source=news", title: "Backup title", savedAt: null, tags: ["reading", "Research"],
  note: "Another note.", stage: "done", pinned: true,
};

test("backup review separates new records, matching URLs and repeats in file order", async () => {
  const { enqueue, writes } = storage([saved]);
  const { sources } = await enqueue({ type: "list" });
  const text = exportBackup([richer, saved, { url: first, title: "New" }, { url: first, title: "Other" }]);
  assert.throws(() => reviewBackup([saved, saved], text), /duplicate URLs/u);
  const { rows, available } = reviewBackup(sources, text);
  assert.equal(available, 499);
  assert.deepEqual(rows.map((row) => row.kind), ["combine", "repeat", "new", "repeat"]);
  assert.deepEqual([rows[1].first, rows[3].first], [1, 3]);
  assert.deepEqual(rows[0].combined, {
    ...saved, tags: ["Reading", "Research"], note: "A local note.\n\nAnother note.", stage: "done", pinned: true,
  });
  assert.deepEqual(sources, [saved]);
  assert.equal(writes(), 0);
});

test("the default backup selection preserves existing sources and skips repeats", async () => {
  const { enqueue, writes } = storage([saved]);
  const text = exportBackup([richer, { url: first, title: "New" }, { url: first, title: "Later" }]);
  const result = await enqueue({ type: "merge-backup", text, before: [saved], selected: [2] });
  assert.deepEqual([result.added, result.combined, result.skipped], [1, 0, 2]);
  assert.equal(result.sources[0].title, "New");
  assert.deepEqual(result.sources[1], saved);
  assert.equal(writes(), 1);
});

test("selective combination is repeatable and undo restores order, metadata and membership", async () => {
  const { enqueue, writes } = storage([saved, { url: second, title: "Unchanged" }]);
  const { sources: before } = await enqueue({ type: "list" });
  const text = exportBackup([richer, { url: first, title: "New" }, { url: third, title: "Another" }]);
  const plan = { text, before, selected: [3, 1, 2] };
  const result = await enqueue({ type: "merge-backup", ...plan });
  assert.deepEqual(result.sources.map((item) => item.url), [first, third, url, second]);
  assert.deepEqual([result.added, result.combined, result.skipped], [2, 1, 0]);
  const { rows } = reviewBackup(result.sources, text);
  assert.deepEqual(rows.map((row) => row.kind), ["kept", "kept", "kept"]);
  assert.equal(writes(), 1);
  const undo = await enqueue({ type: "undo-backup", ...plan });
  assert.deepEqual(undo.sources, before);
  assert.equal(writes(), 2);
  await assert.rejects(enqueue({ type: "undo-backup", ...plan }), /no longer be undone/u);
  assert.equal(writes(), 2);
});

test("combination never drops a local pin, regresses reading or appends the same note twice", async () => {
  const before = [{ ...saved, pinned: true, stage: "done", note: "One.\n\nTwo.\n\nThree." }];
  const { enqueue } = storage(before);
  const text = exportBackup([{ ...richer, pinned: false, stage: "saved", note: "Two." }]);
  const result = await enqueue({ type: "merge-backup", before, text, selected: [1] });
  assert.deepEqual(result.sources, [{ ...before[0], tags: ["Reading", "Research"] }]);
});

test("a tag or note limit blocks only that match and cannot be bypassed with a selection", async () => {
  const before = [{ ...saved, note: "x".repeat(2000) }, { ...saved, url: first }];
  const { enqueue, writes } = storage(before);
  const text = exportBackup([
    richer, { ...richer, url: first, tags: Array.from({ length: 12 }, (_, i) => "Tag" + i) },
    { url: second, title: "Valid" },
  ]);
  const { rows } = reviewBackup(before, text);
  assert.deepEqual(rows.map((row) => row.kind), ["blocked", "blocked", "new"]);
  assert.match(rows[0].reason, /2000/u);
  assert.match(rows[1].reason, /12 tags/u);
  for (const selected of [[], [1, 3], [2, 3], [3, 3], [4], ["3"]]) {
    await assert.rejects(enqueue({ type: "merge-backup", before, text, selected }), /Select|selection/u);
  }
  assert.equal(writes(), 0);
  const result = await enqueue({ type: "merge-backup", before, text, selected: [3] });
  assert.deepEqual(result.sources.slice(1), before);
  assert.equal(writes(), 1);
});

test("invalid backups and stale snapshots cannot overwrite or undo a newer local edit", async () => {
  const { enqueue, writes } = storage([saved]);
  const plan = { type: "merge-backup", before: [saved], text: exportBackup([richer]), selected: [1] };
  await assert.rejects(enqueue({ ...plan, before: null }), /Invalid backup review/u);
  await assert.rejects(enqueue({ ...plan, text: exportBackup([richer, { url: "missing" }]) }), /source 2/u);
  assert.equal(writes(), 0);
  await enqueue(plan);
  await enqueue({ type: "update", url, note: "New work" });
  await assert.rejects(enqueue(plan), /Review the backup again/u);
  await assert.rejects(enqueue({ ...plan, type: "undo-backup" }), /no longer be undone/u);
  assert.equal((await enqueue({ type: "list" })).sources[0].note, "New work");
  assert.equal(writes(), 2);
});

test("a full collection still accepts additive edits without adding another source", async () => {
  const { enqueue, writes } = storage([saved, ...Array.from({ length: 499 }, (_, i) => ({ url: url + "/" + i }))]);
  const { sources: before } = await enqueue({ type: "list" });
  const text = exportBackup([richer, { url: first, title: "Too many" }]);
  await assert.rejects(enqueue({ type: "merge-backup", text, before, selected: [1, 2] }), /500-source/u);
  assert.equal(writes(), 0);
  const result = await enqueue({ type: "merge-backup", text, before, selected: [1] });
  assert.equal(result.sources.length, 500);
  assert.equal(result.sources[0].stage, "done");
  assert.equal(writes(), 1);
});

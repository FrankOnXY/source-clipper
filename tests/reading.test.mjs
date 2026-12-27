import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup, parseBackup } from "../extension/backup.mjs";
import { planMerge, parseLinkList } from "../extension/import-list.mjs";
import { normalizeRecord } from "../extension/records.mjs";
import { searchSources, sortSources } from "../extension/search.mjs";
import { formatSources } from "../extension/sources.mjs";
import { createRequestQueue } from "../extension/worker.mjs";

const url = "https://example.com/research";
const saved = normalizeRecord({ url, title: "Research" });

test("reads a UTF-8 backup containing a BOM and preserves workflow fields", () => {
  const source = { ...saved, stage: "reading", pinned: true };
  assert.deepEqual(parseBackup("\uFEFF" + exportBackup([source])), [source]);
  assert.throws(() => parseBackup({}), /JSON text/u);
});

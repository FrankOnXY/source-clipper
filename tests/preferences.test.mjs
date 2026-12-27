import assert from "node:assert/strict";
import test from "node:test";
import { readSort, rememberSort } from "../extension/preferences.mjs";

test("sort preference defaults sensibly and shares storage without affecting sources", async () => {
  const saved = { sources: ["fixture"] };
  const storage = {
    async get() { return saved; },
    async set(delta) { Object.assign(saved, delta); },
  };
  assert.equal(await readSort(storage), "newest");
  await rememberSort(storage, "pinned");
  assert.equal(await readSort(storage), "pinned");
  assert.deepEqual(saved.sources, ["fixture"]);
  await assert.rejects(rememberSort(storage, "wrong"), /Unknown sort order/u);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { formatSources, normalizeSource } from "../extension/sources.mjs";
import { handleSourcesRequest } from "../extension/worker.mjs";

test("strips tracking keys without re-encoding unrelated query values", () => {
  const raw = "https://example.com/story?q=a%20b&UTM_CAMPAIGN=x&ref=a+b#section";
  assert.equal(normalizeSource(raw, "  A\nstory  ").url, "https://example.com/story?q=a%20b&ref=a+b#section");
  assert.equal(normalizeSource(raw, "  A\nstory  ").title, "A story");
});

test("rejects non-web tabs and credentials in URLs", () => {
  for (const url of ["chrome://settings", "file:///tmp/index.html", "https://user:pass@example.com/"]) {
    assert.throws(() => normalizeSource(url, "Title"));
  }
});

test("exports escaped Markdown and plain URLs", () => {
  const sources = [{title: "Brief [1]", url: "https://example.com/(report)"}];
  assert.equal(formatSources(sources, "markdown"), "- [Brief \\[1\\]](<https://example.com/(report)>)");
  assert.equal(formatSources(sources, "urls"), sources[0].url);
});

test("deduplicates a captured URL and deletes by normalized URL", async () => {
  const local = {};
  const storage = {
    async get() { return local; },
    async set(data) { Object.assign(local, data); },
  };
  const source = {type: "save", title: "Brief", url: "https://example.com/?utm_source=brief"};
  assert.equal((await handleSourcesRequest(source, storage)).saved, true);
  assert.equal((await handleSourcesRequest(source, storage)).saved, false);
  assert.equal((await handleSourcesRequest({type: "list"}, storage)).sources.length, 1);
  await handleSourcesRequest({type: "remove", url: "https://example.com/"}, storage);
  assert.deepEqual(local.sources, []);
});

test("manifest uses temporary tab access and local storage", async () => {
  const manifest = JSON.parse(await readFile(new URL("../extension/manifest.json", import.meta.url), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ["activeTab", "storage"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts, undefined);
});

test("manifest icons match the PNG dimensions used by Chrome", async () => {
  const manifest = JSON.parse(await readFile(new URL("../extension/manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(manifest.icons), ["16", "32", "48", "128"]);
  for (const [size, path] of Object.entries(manifest.icons)) {
    const png = await readFile(new URL("../extension/" + path, import.meta.url));
    assert.equal(png.subarray(12, 16).toString("ascii"), "IHDR");
    assert.equal(png.readUInt32BE(16), Number(size));
    assert.equal(png.readUInt32BE(20), Number(size));
  }
  assert.equal(manifest.action.default_icon["16"], manifest.icons["16"]);
  assert.equal(manifest.action.default_icon["32"], manifest.icons["32"]);
});

test("preserves the full final emoji at the title size boundary", () => {
  const input = "a".repeat(299) + "🌱z";
  assert.equal(normalizeSource("https://example.org", input).title, "a".repeat(299) + "🌱");
});

test("rejects oversize raw and percent-encoded captures", () => {
  assert.throws(() => normalizeSource("https://example.org/" + "a".repeat(8192), "Title"), /8192/u);
  assert.throws(() => normalizeSource("https://example.org/" + "测".repeat(1000), "Title"), /8192/u);
});

test("exports Markdown metacharacters as literal title text", () => {
  const source = { title: "A <tag> & _title_", url: "https://example.org/" };
  assert.equal(formatSources([source], "markdown"), "- [A \\<tag\\> \\& \\_title\\_](<https://example.org/>)");
});

test("CSV escapes formula-like values and quoted multiline notes", () => {
  const data = formatSources([
    { title: "=total", url: "https://example.org/", tags: ["A", "B"], note: 'Line 1\n"He said"' },
  ], "csv");
  assert.equal(data, '"Title","URL","Tags","Note","Saved at"\r\n' +
    '"\'=total","https://example.org/","A; B","Line 1\n""He said""",""');
});

test("spreadsheet exports quote formula markers after leading control bytes", () => {
  const title = "\u0000\u001f  +42";
  const source = { title, url: "https://example.org/" };
  const csv = formatSources([source], "csv").split("\r\n")[1];
  const tsv = formatSources([source], "tsv").split("\n")[1];
  assert.equal(csv.split(",")[0], '"\'' + title + '"');
  assert.equal(tsv.split("\t")[0], "'" + title);
});

test("a title truncated at a word boundary stays stable when normalized again", () => {
  const prefix = "a".repeat(299);
  const source = normalizeSource("https://example.org", prefix + " next");
  assert.equal(source.title, prefix);
  assert.deepEqual(normalizeSource(source.url, source.title), source);
});

import assert from "node:assert/strict";
import test from "node:test";
import { exportBackup, parseBackup } from "../extension/backup.mjs";
import { parseLinkList } from "../extension/import-list.mjs";
import { normalizeRecord, SOURCE_STAGES } from "../extension/records.mjs";
import { formatSources } from "../extension/sources.mjs";

// Cross the title boundaries with citation escapes, distinct URL forms and
// every reading stage. Indexes identify a reproducible case on failure.
function* examples() {
  const titles = ["", "A\tTitle", "café", "档案 🌱", "a".repeat(299), "🌐".repeat(301)];
  const suffixes = ["", "[1]", " <more>", "*_~", "\\", "`code`", "A & B"];
  const paths = ["/", "/article(1)", "/图?q=a%20b", "/?p=1&ref=notes#two", "/?utm_source=list"];
  for (const title of titles) {
    for (const suffix of suffixes) {
      for (const path of paths) {
        for (const stage of SOURCE_STAGES) {
          yield normalizeRecord({
            title: title + suffix,
            url: "https://example.org" + path,
            stage,
            pinned: stage === "reading",
            note: "First line\r\n" + suffix,
            tags: ["Research", "research", "资料"],
          });
        }
      }
    }
  }
}

test("generated records survive JSON backup and Markdown citation round trips", () => {
  let index = 0;
  for (const record of examples()) {
    const label = "Generated record " + index++;
    assert.deepEqual(parseBackup(exportBackup([record])), [record], label);
    const markdown = formatSources([record], "markdown");
    assert.deepEqual(parseLinkList(markdown), [{ title: record.title, url: record.url }], label);
  }
  assert.ok(index >= 600);
});

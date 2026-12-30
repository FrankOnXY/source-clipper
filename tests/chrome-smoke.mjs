import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { exportBackup, parseBackup } from "../extension/backup.mjs";

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error("Set CHROME_PATH to a compatible Chrome executable.");
const require = createRequire(process.env.PUPPETEER_PACKAGE ?? import.meta.url);
const { default: puppeteer } = require("puppeteer-core");
const extensionPath = process.env.CLIPPER_EXTENSION_PATH
  ?? fileURLToPath(new URL("../extension", import.meta.url));
const chromeArgs = ["--disable-background-networking", "--no-first-run"];
if (process.env.CLIPPER_CI_NO_SANDBOX === "1") chromeArgs.push("--no-sandbox");
const server = createServer((_, response) => {
  response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  const title = process.env.CLIPPER_SCREENSHOT ? "Research reading list" : "Fixture [source]";
  response.end("<!doctype html><title>" + title + "</title><p>Local test source</p>");
});
await new Promise((resolve) => { server.listen(0, "127.0.0.1", resolve); });
const scratch = await mkdtemp(join(tmpdir(), "clipper-chrome-"));
let browser;
try {
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    pipe: true,
    enableExtensions: true,
    args: chromeArgs,
  });
  const page = await browser.newPage();
  const address = "http://127.0.0.1:" + server.address().port + "/story";
  await page.goto(address + "?utm_source=fixture");
  const extension = await browser.installExtension(extensionPath);
  await extension.triggerAction(page);
  const target = await browser.waitForTarget((candidate) =>
    candidate.url() === "chrome-extension://" + extension.id + "/popup.html");
  const popup = await target.asPage();
  await popup.waitForFunction(
    (title) => document.querySelector("#page").textContent === title &&
      !document.querySelector("#save").disabled,
    {},
    process.env.CLIPPER_SCREENSHOT ? "Research reading list" : "Fixture [source]",
  );
  assert.equal(await popup.$eval("body", (node) => node.clientWidth), 420);
  await popup.click("#save");
  await popup.waitForSelector("#sources a");
  assert.equal(await popup.$eval("#sources a", (node) => node.href), address);
  await popup.click("#save");
  await popup.waitForFunction(() => document.querySelector("#status").textContent.includes("already saved"));
  assert.equal((await popup.$$("#sources li")).length, 1);
  await popup.type("#filter", "no-match");
  assert.equal((await popup.$$("#sources li")).length, 0);
  await popup.$eval("#filter", (input) => {
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await popup.click("#copy-markdown");
  await popup.waitForFunction(() => document.querySelector("#status").textContent.includes("Copied 1 source"));
  await popup.click('[data-action="edit"]');
  await popup.waitForSelector("#editor[open]");
  await popup.$eval("#edit-title", (input) => { input.value = "Edited research source"; });
  await popup.type("#edit-tags", "Background, context");
  await popup.type("#edit-note", "Follow up on methodology.");
  await popup.select("#edit-stage", "reading");
  await popup.click("#edit-pinned");
  await popup.click("#save-edit");
  await popup.waitForFunction(() => document.querySelector("#sources a")?.textContent === "Edited research source");
  assert.equal(await popup.$eval("#sources .tags", (node) => node.textContent), "Background, context");
  assert.match(await popup.$eval("#sources .note-summary", (node) => node.textContent), /methodology/u);
  assert.match(await popup.$eval("#sources .source-workflow", (node) => node.textContent), /Pinned · Reading/u);
  await popup.select("#stage-filter", "done");
  assert.equal((await popup.$$("#sources li")).length, 0);
  await popup.select("#stage-filter", "reading");
  await popup.select("#tag-filter", "background, context");
  await popup.click("#select-results");
  assert.match(await popup.$eval("#count", (node) => node.textContent), /1 selected/u);
  await popup.click("#edit-selection");
  await popup.waitForSelector("#bulk-dialog[open]");
  await popup.select("#bulk-change", "tag");
  await popup.type("#bulk-tag", "Batch review");
  await popup.click("#bulk-apply");
  await popup.waitForFunction(() =>
    document.querySelector("#sources .tags")?.textContent.includes("Batch review") &&
    document.querySelector("#status").textContent.includes("Updated 1"));

  await popup.click("#preview-export");
  await popup.select("#preview-format", "csv");
  assert.match(await popup.$eval("#export-text", (node) => node.value), /"Edited research source"/u);
  await popup.click("#select-export");
  assert.ok(await popup.$eval("#export-text", (node) => node.selectionEnd > 0));
  await popup.click('#export-dialog button[type="submit"]');
  await popup.click("#clear-selection");
  await popup.click("#reset-filters");
  assert.equal(await popup.$eval("#stage-filter", (node) => node.value), "");
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  await popup.click("#undo");
  await popup.waitForSelector("#sources a");
  assert.equal(await popup.$eval("#sources a", (node) => node.textContent), "Edited research source");
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  const importPath = join(scratch, "fixture.json");
  await writeFile(importPath, exportBackup([{
    url: address, title: "Restored article", note: "Imported note", tags: ["Imported"],
  }]), "utf8");
  await popup.click(".backup-menu summary");
  const input = await popup.$("#backup-file");
  await checkBackupReview(popup, input, scratch);
  await input.uploadFile(importPath);
  await popup.waitForSelector("#backup-dialog[open] #backup-apply:enabled");
  await popup.click("#backup-apply");
  await popup.waitForFunction(() => document.querySelector("#status").textContent.includes("Imported 1"));
  assert.equal(await popup.$eval("#sources a", (node) => node.textContent), "Restored article");
  await input.uploadFile(importPath);
  await popup.waitForSelector("#backup-dialog[open] #backup-items .kept");
  assert.match(await popup.$eval("#backup-summary", (node) => node.textContent), /1 skipped/u);
  assert.equal(await popup.$eval("#backup-apply", (button) => button.disabled), true);
  await popup.keyboard.press("Escape");
  await popup.waitForSelector("#backup-dialog:not([open])");
  const session = await popup.createCDPSession();
  const downloads = join(scratch, "downloads");
  await session.send("Page.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  await popup.click("#backup-download");
  await popup.waitForFunction(() => document.querySelector("#status").textContent.includes("Backup prepared"));
  let downloaded;
  for (let attempt = 0; attempt < 40 && !downloaded; attempt++) {
    const files = await readdir(downloads).catch((error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    });
    downloaded = files.find((name) => name.endsWith(".json"));
    if (!downloaded) await delay(100);
  }
  assert.ok(downloaded, "Chrome should download a backup file");
  const restored = parseBackup(await readFile(join(downloads, downloaded), "utf8"));
  assert.equal(restored.length, 1);
  assert.equal(restored[0].note, "Imported note");
  await checkPastedLinks(popup, address);
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  await popup.click("#paste-links");
  await popup.waitForSelector("#paste-dialog[open]");
  assert.equal(await popup.$eval("#paste-text", (text) => text.value), "");
  await popup.type("#paste-text", "- [Pasted source](<" + address + ">)\nhttps://example.org/omit");
  await popup.click("#check-paste");
  await popup.waitForFunction(() => !document.querySelector("#import-paste").disabled);
  assert.equal((await popup.$$("#sources li")).length, 0);
  await popup.click("#paste-none");
  assert.equal(await popup.$eval("#import-paste", (button) => button.disabled), true);
  await popup.click("#paste-all");
  await popup.focus('#paste-items input[value="2"]');
  await popup.keyboard.press("Space");
  assert.equal((await popup.$$("#paste-items input:checked")).length, 1);
  await popup.click("#check-paste");
  await popup.waitForSelector("#import-paste:enabled");
  assert.equal((await popup.$$("#paste-items input:checked")).length, 1);
  await popup.click("#import-paste");
  await popup.waitForFunction(() => document.querySelector("#sources a")?.textContent === "Pasted source");
  assert.equal((await popup.$$("#sources li")).length, 1);
  assert.match(await popup.$eval("#status", (node) => node.textContent), /left out 1/u);
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  await checkPasteCapacity(popup, input, scratch);
  await popup.click(".backup-menu summary");
  await checkSelection(popup);
  if (process.env.CLIPPER_COVERAGE_DIR) {
    const workerTarget = await browser.waitForTarget((candidate) =>
      candidate.type() === "service_worker" &&
      candidate.url() === "chrome-extension://" + extension.id + "/worker.mjs");
    const worker = await workerTarget.worker();
    for (const [name, context] of [["popup", popup], ["worker", worker]]) {
      const snapshot = await context.evaluate(() => globalThis.__coverage__);
      assert.ok(snapshot, "Missing instrumentation in " + name);
      await writeFile(join(process.env.CLIPPER_COVERAGE_DIR, name + ".json"), JSON.stringify(snapshot));
    }
  }
  if (process.env.CLIPPER_SCREENSHOT) {
    await popup.evaluate(async () => {
      await chrome.runtime.sendMessage({
        type: "save",
        title: "GitHub Docs · Managing releases",
        url: "https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository",
      });
      await chrome.runtime.sendMessage({
        type: "save",
        title: "Chrome Developers · Extension permissions",
        url: "https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions",
      });
      await chrome.runtime.sendMessage({
        type: "save",
        title: "CommonMark · Markdown specification",
        url: "https://spec.commonmark.org/",
      });
    });
    await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 3);
    await popup.evaluate(async () => {
      await chrome.runtime.sendMessage({
        type: "update", url: "https://spec.commonmark.org/",
        title: "CommonMark specification", tags: ["Writing", "Reference"],
        note: "Check link syntax before exporting the reading list.",
        stage: "reading", pinned: true,
      });
    });
    await popup.select("#sort", "pinned");
    await popup.waitForFunction(async () => (await chrome.storage.local.get("preferredSort")).preferredSort === "pinned");
    await popup.reload();
    await popup.waitForFunction(() => document.querySelector("#sources .note-summary") !== null);
    assert.equal(await popup.$eval("#sort", (node) => node.value), "pinned");
    await popup.screenshot({ path: process.env.CLIPPER_SCREENSHOT });
  }
  console.log("Chrome " + await browser.version());
  console.log("Toolbar capture, deduplication, search, editing, tag filter, Shift+click and Shift+Space ranges, hidden selections, paused tag restoration, bulk review, preview invalidation, bulk tag editing, CSV preview, clipboard, undo, JSON review, selective combination, stale preview, merge undo, backup download, pasted link review, keyboard correction, stale review invalidation, and partial import passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => { server.close(resolve); });
  await rm(scratch, { recursive: true, force: true });
}

async function checkSelection(popup) {
  // Synthetic sources remain in the temporary test profile.
  await popup.evaluate(async () => {
    for (const id of ["north", "south", "west"]) {
      await chrome.runtime.sendMessage({ type: "save", title: id, url: "https://example.org/" + id });
    }
  });
  const checks = "#sources .source-selection";
  const checked = () => popup.$$eval("#sources input:checked", (nodes) => nodes.length);
  const text = (selector) => popup.$eval(selector, (node) => node.textContent);
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 3);
  await checkPausedTag(popup);
  await popup.click(checks);
  assert.equal(await checked(), 1);
  await popup.keyboard.down("Shift");
  await popup.click("#sources li:last-child .source-selection");
  await popup.keyboard.up("Shift");
  assert.equal(await checked(), 3);
  await popup.click("#clear-selection");
  await popup.click(checks);
  await popup.focus("#sources li:last-child .source-selection");
  await popup.keyboard.down("Shift");
  await popup.keyboard.press("Space");
  await popup.keyboard.up("Shift");
  assert.equal(await checked(), 3);
  await popup.type("#filter", "north");
  assert.match(await text("#count"), /3 selected · 2 hidden/u);
  // Headless keyboard bindings vary by OS. Check that both native shortcuts
  // are left to the text field, without imposing one platform's behavior.
  assert.equal(await popup.$eval("#filter", (node) => ["ctrlKey", "metaKey"].every((modifier) =>
    node.dispatchEvent(new KeyboardEvent("keydown", {
      key: "a", [modifier]: true, bubbles: true, cancelable: true,
    })))), true);
  await popup.click("#deselect-results");
  assert.equal(await checked(), 0);
  assert.match(await text("#count"), /2 selected · 2 hidden/u);
  await popup.click("#selected-only");
  assert.equal(await checked(), 2);
  assert.equal(await popup.$eval("#filter", (node) => node.disabled), true);
  assert.equal(await popup.$eval("#selected-only", (node) => node.getAttribute("aria-pressed")), "true");
  await popup.click("#selected-only");
  assert.equal(await popup.$eval("#filter", (node) => node.value), "north");
  assert.equal((await popup.$$(checks)).length, 1);
  await popup.click("#select-results");
  assert.match(await text("#count"), /3 selected · 2 hidden/u);
  await popup.click("#edit-selection");
  assert.match(await text("#bulk-count"), /3 selected · 2 hidden/u);
  assert.equal(await text("#bulk-apply"), "Apply to 3");
  await popup.click("#bulk-review summary");
  assert.equal((await popup.$$("#bulk-items li")).length, 3);
  if (process.env.CLIPPER_REVIEW_SCREENSHOT) {
    await popup.screenshot({ path: process.env.CLIPPER_REVIEW_SCREENSHOT });
  }
  await popup.click("#bulk-cancel");
  await popup.click("#preview-export");
  assert.match(await text("#export-count"), /3 selected · 2 hidden/u);
  await popup.select("#preview-format", "urls");
  assert.equal(await popup.$eval("#export-text", (node) => node.value.split("\n").length), 3);
  await popup.click('#export-dialog button[type="submit"]');
  await popup.click("#clear-selection");
  await popup.click("#reset-filters");
  assert.equal(await checked(), 0);
  assert.equal((await popup.$$(checks)).length, 3);
  await popup.focus(checks);
  await popup.keyboard.down("Control");
  await popup.keyboard.press("a");
  await popup.keyboard.up("Control");
  assert.equal(await checked(), 3);
  assert.equal(await popup.$eval(checks, (node) => node === document.activeElement), true);
  await popup.click("#selected-only");
  await popup.click(checks);
  assert.equal((await popup.$$(checks)).length, 2);
  assert.equal(await popup.$eval(checks, (node) => node === document.activeElement), true);
  await popup.click("#preview-export");
  // Keep an unselected record. Losing the selection must not export that record.
  await popup.evaluate(async () => {
    const { sources } = await chrome.storage.local.get("sources");
    await chrome.storage.local.set({ sources: [sources[0]] });
  });
  await popup.waitForFunction(() =>
    !document.querySelector("#export-dialog").open && document.querySelectorAll("#sources li").length === 1);
  assert.equal(await checked(), 0);
  await popup.evaluate(() => chrome.storage.local.remove("sources"));
  await popup.waitForFunction(() =>
    !document.querySelector("#export-dialog").open && document.querySelectorAll("#sources li").length === 0);
}

async function checkPausedTag(popup) {
  await popup.evaluate(() => chrome.runtime.sendMessage({
    type: "update", url: "https://example.org/north", tags: ["Research"],
  }));
  const option = '#tag-filter option[value="research"]';
  await popup.waitForSelector(option);
  await popup.select("#tag-filter", "research");
  assert.deepEqual(await popup.$$eval("#sources a", (links) => links.map((link) => link.textContent)), ["north"]);
  await popup.click("#select-results");
  await popup.click("#selected-only");
  await popup.click('[data-action="edit"]');
  await popup.waitForSelector("#editor[open]");
  await popup.$eval("#edit-tags", (input) => { input.value = ""; });
  await popup.click("#save-edit");
  await popup.waitForFunction(() => !document.querySelector("#editor").open && !document.querySelector("#sources .tags"));
  assert.equal((await popup.$$("#sources li")).length, 1);
  await popup.click("#selected-only");
  assert.equal(await popup.$eval("#tag-filter", (field) => field.value), "research");
  assert.equal(await popup.$eval(option, (item) => item.textContent), "Research");
  assert.equal((await popup.$$("#sources li")).length, 0);
  assert.equal(await popup.$eval("#empty", (node) => node.textContent), "No matching sources.");
  assert.match(await popup.$eval("#count", (node) => node.textContent), /1 selected · 1 hidden/u);
  await popup.click("#reset-filters");
  assert.equal(await popup.$(option), null);
  assert.equal((await popup.$$("#sources li")).length, 3);
  await popup.click("#clear-selection");
}

async function checkPastedLinks(popup, saved) {
  await popup.click("#paste-links");
  await popup.waitForSelector("#paste-dialog[open]");
  const lines = [
    "- [Research handbook](<https://example.org/guide?utm_source=list>)",
    "https://example.org/guide",
    "missing-url",
    saved,
    "https://example.org/notes",
    "file:///missing",
  ];
  await popup.keyboard.sendCharacter(lines.join("\n"));
  await popup.keyboard.down("Control");
  await popup.keyboard.press("Enter");
  await popup.keyboard.up("Control");
  await popup.waitForSelector("#paste-items .invalid");
  assert.deepEqual(await popup.$$eval("#paste-items li", (rows) => rows.map((row) => row.className)),
    ["new", "repeat", "invalid", "saved", "new", "invalid"]);
  assert.equal(await popup.$eval("#paste-items .domain", (node) => node.textContent), "https://example.org/guide");
  assert.match(await popup.$eval("#paste-preview", (node) => node.textContent), /2 invalid lines/u);
  assert.equal(await popup.$eval("#import-paste", (button) => button.disabled), true);
  assert.ok(await popup.$eval("#import-paste", (button) => button.getBoundingClientRect().bottom <= innerHeight),
    "The action row should remain visible while reviewing a long paste");
  if (process.env.CLIPPER_IMPORT_SCREENSHOT) {
    await popup.screenshot({ path: process.env.CLIPPER_IMPORT_SCREENSHOT });
  }
  await popup.click("#paste-items .repeat button");
  const selection = () => popup.$eval("#paste-text", (node) => node.value.slice(node.selectionStart, node.selectionEnd));
  assert.equal(await selection(), lines[1]);
  await popup.click("#paste-errors");
  assert.equal(await selection(), lines[2]);
  await popup.keyboard.sendCharacter("https://example.org/fixed");
  assert.equal((await popup.$$("#paste-items li")).length, 0);
  await popup.$eval("#paste-text", (node) => {
    node.value = node.value.split("\n").slice(0, -1).join("\n");
    node.dispatchEvent(new Event("input"));
  });
  await popup.click("#check-paste");
  await popup.waitForSelector("#import-paste:enabled");
  await popup.evaluate((url) => chrome.runtime.sendMessage({ type: "update", url, note: "Changed" }), saved);
  await popup.waitForSelector("#paste-review[hidden]");
  assert.match(await popup.$eval("#paste-preview", (node) => node.textContent), /Check links again/u);
  assert.equal(await popup.$eval("#import-paste", (button) => button.disabled), true);
  await popup.keyboard.press("Escape");
  await popup.waitForSelector("#paste-dialog:not([open])");
  assert.equal((await popup.$$("#sources li")).length, 1);
}

async function checkPasteCapacity(popup, input, scratch) {
  await popup.evaluate(() => chrome.storage.local.set({
    sources: Array.from({ length: 499 }, (_, i) => ({ url: "https://example.org/saved/" + i })),
  }));
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 499);
  const file = join(scratch, "two-new.json");
  await writeFile(file, exportBackup([
    { url: "https://example.org/one", title: "One" }, { url: "https://example.org/two", title: "Two" },
  ]));
  await input.uploadFile(file);
  await popup.waitForSelector("#backup-dialog[open] .new");
  assert.equal(await popup.$eval("#backup-apply", (button) => button.disabled), true);
  await popup.click("#backup-new");
  assert.deepEqual(await popup.$$eval("#backup-items input:checked", (boxes) => boxes.map((box) => box.value)), ["1"]);
  assert.equal(await popup.$eval("#backup-apply", (button) => button.disabled), false);
  await popup.click("#backup-cancel");
  await popup.waitForSelector("#backup-dialog:not([open])");
  await popup.click("#paste-links");
  await popup.waitForSelector("#paste-dialog[open]");
  await popup.keyboard.sendCharacter("https://example.org/fit\nhttps://example.org/overflow");
  await popup.click("#check-paste");
  await popup.waitForSelector("#paste-items .new");
  assert.equal(await popup.$eval("#import-paste", (button) => button.disabled), true);
  assert.equal(await popup.$eval("#paste-all", (button) => button.textContent), "Select first link");
  await popup.click("#paste-all");
  assert.equal(await popup.$eval("#paste-items input:checked", (box) => box.value), "1");
  await popup.click("#import-paste");
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 500);
  const result = await popup.evaluate(async () => (await chrome.storage.local.get("sources")).sources);
  assert.equal(result[0].url, "https://example.org/fit");
  assert.equal(result.some((source) => source.url.endsWith("/overflow")), false);
  await popup.evaluate(() => chrome.storage.local.set({ sources: [] }));
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
}

async function checkBackupReview(popup, input, scratch) {
  const path = join(scratch, "backup-review.json");
  const source = {
    url: "https://example.org/research", title: "Research handbook",
    note: "Check chapter 2.", tags: ["Sources"], stage: "reading", savedAt: null,
  };
  const read = () => popup.evaluate(async () => (await chrome.storage.local.get("sources")).sources);
  await popup.evaluate((item) => chrome.storage.local.set({ sources: [item] }), source);
  await popup.waitForSelector("#sources a");
  await writeFile(path, exportBackup([source, { url: "not a url", title: "Bad record" }]));
  await input.uploadFile(path);
  await popup.waitForFunction(() => document.querySelector("#status").textContent.includes("source 2 is invalid"));
  assert.deepEqual(await read(), [source]);
  await writeFile(path, exportBackup([
    { ...source, title: "Handbook", tags: ["Books"], note: "Add the index.", stage: "done", pinned: true },
    { url: "https://example.org/glossary", title: "Glossary" },
    { url: "https://example.org/glossary?utm_medium=archive", title: "Glossary copy" },
    { url: "https://example.org/skip", title: "Leave out" },
  ]));
  await input.uploadFile(path);
  await popup.waitForSelector("#backup-dialog[open] .combine input");
  assert.deepEqual(await read(), [source]);
  assert.deepEqual(await popup.$$eval("#backup-items li", (rows) => rows.map((row) => row.className)),
    ["combine", "new", "repeat", "new"]);
  assert.equal(await popup.$eval("#backup-items .combine input", (box) => box.checked), false);
  await popup.click("#backup-clear");
  assert.equal(await popup.$eval("#backup-apply", (button) => button.disabled), true);
  await popup.click("#backup-new");
  await popup.click('#backup-items input[value="4"]');
  await popup.focus("#backup-items .combine input");
  await popup.keyboard.press("Space");
  assert.match(await popup.$eval("#backup-summary", (node) => node.textContent), /1 new · 1 to combine · 2 skipped/u);
  if (process.env.CLIPPER_BACKUP_SCREENSHOT) {
    await popup.screenshot({ path: process.env.CLIPPER_BACKUP_SCREENSHOT });
  }
  await popup.click("#backup-items .combine summary");
  await popup.waitForSelector("#backup-items .combine dd");
  assert.match(await popup.$eval("#backup-items .combine dl", (node) => node.textContent),
    /Result · Check chapter 2\.\n\nAdd the index\./u);
  assert.ok(await popup.$eval("#backup-apply", (button) => button.getBoundingClientRect().bottom <= innerHeight));
  if (process.env.CLIPPER_COMPARE_SCREENSHOT) {
    await popup.$eval("#backup-items .combine dt:nth-of-type(2)", (node) => node.scrollIntoView({ block: "center" }));
    await popup.screenshot({ path: process.env.CLIPPER_COMPARE_SCREENSHOT });
  }
  await popup.click("#backup-apply");
  await popup.waitForSelector("#undo-backup:not([hidden])");
  const merged = await read();
  assert.deepEqual(merged.map((item) => item.title), ["Glossary", source.title]);
  assert.deepEqual(merged[1].tags, ["Sources", "Books"]);
  assert.equal(merged[1].note, "Check chapter 2.\n\nAdd the index.");
  assert.equal(merged[1].stage, "done");
  assert.equal(merged[1].pinned, true);
  await popup.click("#undo-backup");
  await popup.waitForFunction(() => document.querySelector("#status").textContent === "Backup merge undone.");
  assert.deepEqual(await read(), [source]);

  await input.uploadFile(path);
  await popup.waitForSelector("#backup-dialog[open] .combine input");
  await popup.evaluate((url) => chrome.runtime.sendMessage({ type: "update", url, note: "Newer note" }), source.url);
  await popup.waitForSelector("#backup-refresh:not([hidden])");
  assert.equal(await popup.$eval("#backup-apply", (button) => button.disabled), true);
  await popup.click("#backup-refresh");
  await popup.waitForSelector("#backup-dialog[open] #backup-apply:enabled");
  await popup.click("#backup-apply");
  await popup.waitForSelector("#undo-backup:not([hidden])");
  assert.equal((await read()).at(-1).note, "Newer note");
  await popup.evaluate(() => chrome.storage.local.set({ sources: [] }));
  await popup.waitForSelector("#undo-backup[hidden]");
}

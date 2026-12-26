import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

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
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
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
    (title) => document.querySelector("#page").textContent === title,
    {},
    process.env.CLIPPER_SCREENSHOT ? "Research reading list" : "Fixture [source]",
  );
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
  await popup.click("#save-edit");
  await popup.waitForFunction(() => document.querySelector("#sources a")?.textContent === "Edited research source");
  assert.equal(await popup.$eval("#sources .tags", (node) => node.textContent), "Background, context");
  assert.match(await popup.$eval("#sources .note-summary", (node) => node.textContent), /methodology/u);
  await popup.select("#tag-filter", "background, context");
  await popup.click("#select-results");
  assert.match(await popup.$eval("#count", (node) => node.textContent), /1 selected/u);
  await popup.click("#preview-export");
  await popup.select("#preview-format", "csv");
  assert.match(await popup.$eval("#export-text", (node) => node.value), /"Edited research source"/u);
  await popup.click("#select-export");
  assert.ok(await popup.$eval("#export-text", (node) => node.selectionEnd > 0));
  await popup.click('#export-dialog button[type="submit"]');
  await popup.click("#clear-selection");
  await popup.select("#tag-filter", "");
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  await popup.click("#undo");
  await popup.waitForSelector("#sources a");
  assert.equal(await popup.$eval("#sources a", (node) => node.textContent), "Edited research source");
  await popup.click('[data-action="remove"]');
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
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
    await popup.screenshot({path: process.env.CLIPPER_SCREENSHOT});
  }
  console.log("Chrome " + await browser.version());
  console.log("Toolbar capture, deduplication, search, editing, tag filter, selection, CSV preview, clipboard, and undo passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}

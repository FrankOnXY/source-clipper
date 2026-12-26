import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const executablePath = process.env.CHROME_PATH;
if (!executablePath) throw new Error("Set CHROME_PATH to a compatible Chrome executable.");
const require = createRequire(process.env.PUPPETEER_PACKAGE ?? import.meta.url);
const { default: puppeteer } = require("puppeteer-core");
const server = createServer((_, response) => {
  response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  response.end("<!doctype html><title>Fixture [source]</title><p>Local test source</p>");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await puppeteer.launch({
    executablePath,
    headless: true,
    pipe: true,
    enableExtensions: true,
    args: ["--disable-background-networking", "--no-first-run"],
  });
  const page = await browser.newPage();
  const address = "http://127.0.0.1:" + server.address().port + "/story";
  await page.goto(address + "?utm_source=fixture");
  const extension = await browser.installExtension(fileURLToPath(new URL("../extension", import.meta.url)));
  await extension.triggerAction(page);
  const target = await browser.waitForTarget((candidate) =>
    candidate.url() === "chrome-extension://" + extension.id + "/popup.html");
  const popup = await target.asPage();
  await popup.waitForFunction(() => document.querySelector("#page").textContent === "Fixture [source]");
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
  await popup.click("#sources button");
  await popup.waitForFunction(() => document.querySelectorAll("#sources li").length === 0);
  console.log("Chrome " + await browser.version());
  console.log("Toolbar action, active tab capture, deduplication, filter, clipboard, and removal passed.");
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}

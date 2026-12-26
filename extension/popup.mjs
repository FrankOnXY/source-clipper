import { normalizeSource } from "./sources.mjs";

const page = document.querySelector("#page");
const save = document.querySelector("#save");
const status = document.querySelector("#status");
let current;

try {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  current = normalizeSource(tab?.url, tab?.title);
  page.textContent = current.title;
} catch (error) {
  page.textContent = error.message;
  save.disabled = true;
}

save.addEventListener("click", () => {
  status.textContent = current.url;
});

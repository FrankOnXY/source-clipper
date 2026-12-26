import { normalizeSource } from "./sources.mjs";

const page = document.querySelector("#page");
const save = document.querySelector("#save");
const status = document.querySelector("#status");
const list = document.querySelector("#sources");
let current;

async function request(message) {
  const result = await chrome.runtime.sendMessage(message);
  if (!result || result.error) throw new Error(result?.error ?? "Could not reach local storage.");
  return result;
}

function render(items) {
  list.replaceChildren();
  for (const item of items) {
    const row = document.createElement("li");
    row.textContent = item.title;
    list.append(row);
  }
}

try {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  current = normalizeSource(tab?.url, tab?.title);
  page.textContent = current.title;
} catch (error) {
  page.textContent = error.message;
  save.disabled = true;
}

try {
  render((await request({ type: "list" })).sources);
} catch (error) {
  status.textContent = error.message;
}

save.addEventListener("click", async () => {
  save.disabled = true;
  try {
    const result = await request({ type: "save", ...current });
    render(result.sources);
    status.textContent = result.saved ? "Source saved." : "This source is already saved.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    save.disabled = !current;
  }
});

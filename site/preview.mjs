import { formatSources, normalizeSource } from "./sources.mjs";

const format = document.querySelector("[data-format]");
const output = document.querySelector("[data-output]");
const sample = {
  ...normalizeSource(document.querySelector("[data-source]").textContent, "Field notes"),
  tags: ["Research"],
  stage: "reading",
  pinned: true,
};

function render() {
  output.textContent = formatSources([sample], format.value);
}

format.addEventListener("change", render);
render();
format.closest("label").hidden = false;

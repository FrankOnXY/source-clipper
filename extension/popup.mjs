import { exportBackup, MAX_BACKUP_BYTES } from "./backup.mjs";
import { exportSources, listTags, searchSources, sortSources } from "./search.mjs";
import { selectRange, selectRows, selectionCounts, selectionLabel } from "./selection.mjs";
import { readSort, rememberSort } from "./preferences.mjs";
import { readStoredSources } from "./records.mjs";
import { formatSources, normalizeSource } from "./sources.mjs";

const page = document.querySelector("#page");
const save = document.querySelector("#save");
const status = document.querySelector("#status");
const undo = document.querySelector("#undo");
const backupFile = document.querySelector("#backup-file");
const backupImport = document.querySelector("#backup-import");
const list = document.querySelector("#sources");
const downloadExport = document.querySelector("#download-export");
const bulkOpen = document.querySelector("#edit-selection");
const bulkDialog = document.querySelector("#bulk-dialog");
const bulkChange = document.querySelector("#bulk-change");
const bulkCount = document.querySelector("#bulk-count");
const bulkTagLabel = document.querySelector("#bulk-tag-label");
const bulkTag = document.querySelector("#bulk-tag");
const bulkError = document.querySelector("#bulk-error");
const bulkApply = document.querySelector("#bulk-apply");
const selectResults = document.querySelector("#select-results");
const deselectResults = document.querySelector("#deselect-results");
const selectedOnly = document.querySelector("#selected-only");
const clearSelection = document.querySelector("#clear-selection");
const count = document.querySelector("#count");
const empty = document.querySelector("#empty");
const filter = document.querySelector("#filter");
const sort = document.querySelector("#sort");
const resetFilters = document.querySelector("#reset-filters");
const stageFilter = document.querySelector("#stage-filter");
const tagFilter = document.querySelector("#tag-filter");
const copyMarkdown = document.querySelector("#copy-markdown");
const previewExport = document.querySelector("#preview-export");
const exportDialog = document.querySelector("#export-dialog");
const previewFormat = document.querySelector("#preview-format");
const exportText = document.querySelector("#export-text");
const pasteDialog = document.querySelector("#paste-dialog");
const pasteText = document.querySelector("#paste-text");
const pastePreview = document.querySelector("#paste-preview");
const pasteReview = document.querySelector("#paste-review");
const pasteItems = document.querySelector("#paste-items");
const pasteErrors = document.querySelector("#paste-errors");
const pasteAll = document.querySelector("#paste-all");
const pasteNone = document.querySelector("#paste-none");
const cancelPaste = document.querySelector("#cancel-paste");
const importPaste = document.querySelector("#import-paste");
const checkPaste = document.querySelector("#check-paste");
const copyCsv = document.querySelector("#copy-csv");
const copyUrls = document.querySelector("#copy-urls");
const editor = document.querySelector("#editor");
const editForm = document.querySelector("#edit-form");
const editTitle = document.querySelector("#edit-title");
const editTags = document.querySelector("#edit-tags");
const editPinned = document.querySelector("#edit-pinned");
const editStage = document.querySelector("#edit-stage");
const editNote = document.querySelector("#edit-note");
const editError = document.querySelector("#edit-error");
const saveEdit = document.querySelector("#save-edit");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
let editorTrigger;
let preparedPaste;
let pasteRevision = 0;
let importing = false;
let editing;
let current;
let lastRemoval;
let showSelected = false;
let rangeAnchor;
let bulkUrls = [];
let tagSources;
let chosenTag = "";
let sources = [];
const selected = new Set();

async function request(message) {
  const result = await chrome.runtime.sendMessage(message);
  if (!result || result.error) throw new Error(result?.error ?? "Could not reach local storage.");
  return result;
}

function filtered() {
  if (showSelected) return exportSources(sources, [], selected, sort.value);
  return sortSources(searchSources(sources, filter.value, chosenTag, stageFilter.value), sort.value);
}

function exportItems(items = filtered()) {
  return exportSources(sources, items, selected, sort.value);
}

function renderTags() {
  const tags = listTags(sources);
  const active = chosenTag.toLowerCase();
  // Editing the final match while filters are paused must not widen the search.
  if (active && !tags.some((tag) => tag.toLowerCase() === active)) tags.push(chosenTag);
  tagFilter.replaceChildren(new Option("All tags", ""));
  for (const tag of tags) tagFilter.add(new Option(tag, tag.toLowerCase()));
  tagFilter.value = active;
}

function openEditor(item, trigger) {
  editorTrigger = trigger;
  editing = item.url;
  editTitle.value = item.title;
  editTags.value = (item.tags ?? []).join("\n");
  editPinned.checked = Boolean(item.pinned);
  editStage.value = item.stage ?? "saved";
  editNote.value = item.note ?? "";
  editError.textContent = "";
  editor.showModal();
  editTitle.focus();
}

function renderSelectionBar(items) {
  const { visible, remaining } = selectionCounts(selected, items);
  copyMarkdown.disabled = copyUrls.disabled = copyCsv.disabled = previewExport.disabled = !selected.size && !items.length;
  const results = items.length === sources.length
    ? sources.length + (sources.length === 1 ? " source" : " sources")
    : items.length + " of " + sources.length;
  count.textContent = showSelected
    ? selected.size + " selected · Filters paused"
    : results + (selected.size ? " · " + selectionLabel(selected, items) : "");
  selectResults.hidden = showSelected;
  selectResults.disabled = !remaining;
  deselectResults.hidden = !selected.size || showSelected;
  deselectResults.disabled = !visible;
  selectedOnly.hidden = clearSelection.hidden = bulkOpen.hidden = selected.size === 0;
}

// Preserve keyboard focus and scroll position when only checkboxes change.
function syncSelection(rows) {
  renderSelectionBar(rows);
  for (const box of list.querySelectorAll(".source-selection")) {
    box.checked = selected.has(box.dataset.source);
  }
}

function updateSelection(rows, item, checked, extend) {
  selectRange(selected, rows, extend ? rangeAnchor : undefined, item.url, checked);
  rangeAnchor = item.url;
  if (!showSelected) {
    syncSelection(rows);
    return;
  }
  // A deselected row disappears in review mode. Focus its nearest neighbor.
  const index = rows.indexOf(item);
  render();
  if (showSelected) {
    const controls = list.querySelectorAll(".source-selection");
    controls[Math.min(index, controls.length - 1)]?.focus();
  }
}

function render() {
  if (tagSources !== sources) {
    renderTags();
    tagSources = sources;
  }
  const available = new Set(sources.map((source) => source.url));
  for (const url of selected) if (!available.has(url)) selected.delete(url);
  if (!selected.size) showSelected = false;
  selectedOnly.setAttribute("aria-pressed", String(showSelected));
  filter.disabled = tagFilter.disabled = stageFilter.disabled = showSelected;
  resetFilters.hidden = showSelected || !(filter.value || chosenTag || stageFilter.value);
  const items = filtered();
  renderSelectionBar(items);
  const previous = document.activeElement?.dataset;
  const scrollTop = list.scrollTop;
  list.replaceChildren();
  empty.hidden = items.length > 0;
  empty.textContent = sources.length ? "No matching sources." : "No sources saved yet.";
  for (const item of items) {
    const row = document.createElement("li");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "source-selection";
    checkbox.checked = selected.has(item.url);
    checkbox.dataset.source = item.url;
    checkbox.dataset.action = "select";
    checkbox.setAttribute("aria-label", "Select " + item.title);
    checkbox.title = "Shift+click or Shift+Space to select a range";
    checkbox.setAttribute("aria-keyshortcuts", "Shift+Space");
    checkbox.addEventListener("click", (event) => {
      updateSelection(items, item, checkbox.checked, event.shiftKey);
    });
    checkbox.addEventListener("keydown", (event) => {
      if (event.key === " " && event.shiftKey) {
        event.preventDefault();
        if (!event.repeat) updateSelection(items, item, !checkbox.checked, true);
      }
    });
    const details = document.createElement("div");
    details.className = "source-details";
    const link = document.createElement("a");
    link.textContent = item.title;
    link.href = item.url;
    link.title = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const remove = document.createElement("button");
    remove.type = "button";
    remove.dataset.source = item.url;
    remove.dataset.action = "remove";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + item.title);
    remove.addEventListener("click", async () => {
      try {
        const result = await request({ type: "remove", url: item.url });
        sources = result.sources;
        if (result.removed) {
          lastRemoval = { source: result.removed, index: result.index };
          undo.hidden = false;
        }
        render();
        status.textContent = result.removed ? "Source removed." : "Source was already removed.";
      } catch (error) {
        status.textContent = error.message;
      }
    });
    const edit = document.createElement("button");
    edit.type = "button";
    edit.dataset.source = item.url;
    edit.dataset.action = "edit";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", "Edit " + item.title);
    edit.addEventListener("click", () => openEditor(item, edit));
    const domain = document.createElement("span");
    domain.className = "domain";
    domain.textContent = new URL(item.url).hostname;
    if (item.savedAt) {
      const captured = document.createElement("time");
      captured.dateTime = item.savedAt;
      captured.textContent = dateFormat.format(new Date(item.savedAt));
      domain.append(" · ", captured);
    }
    details.append(link, domain);
    if (item.pinned || item.stage) {
      const workflow = document.createElement("span");
      workflow.className = "source-workflow";
      const stage = item.stage === "done" ? "Done" : "Reading";
      workflow.textContent = [item.pinned && "Pinned", item.stage && stage].filter(Boolean).join(" · ");
      details.append(workflow);
    }
    if (item.tags?.length) {
      const tags = document.createElement("div");
      tags.className = "tags";
      for (const value of item.tags) {
        const tag = document.createElement("span");
        tag.textContent = value;
        tags.append(tag);
      }
      details.append(tags);
    }
    if (item.note) {
      const note = document.createElement("span");
      note.className = "note-summary";
      note.textContent = item.note;
      details.append(note);
    }
    row.append(checkbox, details, remove, edit);
    list.append(row);
  }
  if (previous?.source) {
    list.scrollTop = scrollTop;
    const replacement = [...list.querySelectorAll("[data-source]")].find((control) =>
      control.dataset.source === previous.source && control.dataset.action === previous.action);
    (replacement ?? (showSelected ? selectedOnly : filter)).focus({ preventScroll: true });
  }
}

function downloadText(text, type, filename) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const download = document.createElement("a");
  download.href = url;
  download.download = filename;
  download.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function renderExportPreview() {
  const rows = filtered();
  const items = exportItems(rows);
  document.querySelector("#export-count").textContent = selected.size
    ? selectionLabel(selected, rows)
    : items.length + (items.length === 1 ? " visible result" : " visible results");
  exportText.value = items.length ? formatSources(items, previewFormat.value) : "";
  downloadExport.disabled = !items.length;
}

function selectExportText() {
  exportText.focus();
  exportText.select();
}

function openExportPreview(format = "markdown") {
  previewFormat.value = format;
  renderExportPreview();
  exportDialog.showModal();
}

async function copy(format) {
  const items = exportItems();
  if (!items.length) return;
  try {
    await navigator.clipboard.writeText(formatSources(items, format));
    status.textContent = "Copied " + items.length + (items.length === 1 ? " source." : " sources.");
  } catch {
    status.textContent = "Clipboard access failed. Copy the selected text in the preview.";
    openExportPreview(format);
    selectExportText();
  }
}

document.querySelector("#cancel-edit").addEventListener("click", () => editor.close());
editor.addEventListener("close", () => {
  if (!editorTrigger?.isConnected) (showSelected ? selectedOnly : filter).focus({ preventScroll: true });
});
editForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveEdit.disabled = true;
  try {
    const result = await request({
      type: "update",
      url: editing,
      title: editTitle.value,
      tags: editTags.value.split("\n"),
      note: editNote.value,
      stage: editStage.value,
      pinned: editPinned.checked,
    });
    sources = result.sources;
    editor.close();
    render();
    status.textContent = "Changes saved.";
  } catch (error) {
    editError.textContent = error.message;
  } finally {
    saveEdit.disabled = false;
  }
});

undo.addEventListener("click", async () => {
  undo.disabled = true;
  try {
    const result = await request({ type: "restore", ...lastRemoval });
    sources = result.sources;
    lastRemoval = undefined;
    undo.hidden = true;
    render();
    status.textContent = result.restored ? "Source restored." : "Source is already in the collection.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    undo.disabled = false;
  }
});

bulkOpen.addEventListener("click", () => {
  const rows = filtered();
  const targets = exportItems(rows);
  bulkUrls = targets.map((item) => item.url);
  bulkCount.textContent = selectionLabel(selected, rows);
  bulkApply.textContent = "Apply to " + bulkUrls.length;
  document.querySelector("#bulk-review").open = false;
  document.querySelector("#bulk-items").replaceChildren(...targets.map((source) => {
    const row = document.createElement("li");
    row.textContent = source.title;
    const domain = document.createElement("span");
    domain.className = "domain";
    domain.textContent = source.url;
    row.append(domain);
    return row;
  }));
  bulkChange.value = "reading";
  bulkTag.value = "";
  bulkTagLabel.hidden = true;
  bulkTag.required = false;
  bulkError.textContent = "";
  bulkDialog.showModal();
  bulkChange.focus();
});

bulkChange.addEventListener("change", () => {
  bulkTag.required = bulkChange.value === "tag";
  bulkTagLabel.hidden = !bulkTag.required;
  bulkError.textContent = "";
});
document.querySelector("#bulk-cancel").addEventListener("click", () => bulkDialog.close());

document.querySelector("#bulk-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  bulkApply.disabled = bulkChange.disabled = bulkTag.disabled = true;
  const choice = bulkChange.value;
  let edit = { kind: "stage", value: choice };
  if (choice === "tag") edit = { kind: "tag", value: bulkTag.value };
  if (choice === "pin" || choice === "unpin") edit = { kind: "pinned", value: choice === "pin" };
  try {
    const result = await request({ type: "bulk-edit", urls: bulkUrls, edit });
    sources = result.sources;
    bulkDialog.close();
    render();
    if (bulkOpen.hidden) filter.focus();
    status.textContent = "Updated " + result.changed + " · unchanged " + result.unchanged +
      (result.missing ? " · unavailable " + result.missing : "") + ".";
  } catch (error) {
    bulkError.textContent = error.message;
  } finally {
    bulkApply.disabled = bulkChange.disabled = bulkTag.disabled = false;
  }
});

list.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "a") {
    event.preventDefault();
    if (!selectResults.disabled && !showSelected) {
      changeResults(true);
    }
  }
});

selectedOnly.addEventListener("click", () => {
  showSelected = !showSelected;
  rangeAnchor = undefined;
  render();
});

function changeResults(checked) {
  const rows = filtered();
  const keepFocus = list.contains(document.activeElement);
  selectRows(selected, rows, checked);
  rangeAnchor = undefined;
  syncSelection(rows);
  if (!keepFocus) (checked ? deselectResults : selectResults).focus();
}

selectResults.addEventListener("click", () => changeResults(true));
deselectResults.addEventListener("click", () => changeResults(false));
clearSelection.addEventListener("click", () => {
  selected.clear();
  rangeAnchor = undefined;
  render();
  (selectResults.disabled ? filter : selectResults).focus();
});

document.querySelector("#backup-download").addEventListener("click", async (event) => {
  event.currentTarget.disabled = true;
  const button = event.currentTarget;
  try {
    const { sources: currentSources } = await request({ type: "list" });
    const name = "source-clipper-" + new Date().toISOString().slice(0, 10) + ".json";
    downloadText(exportBackup(currentSources), "application/json", name);
    status.textContent = "Backup prepared for " + currentSources.length + " sources.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

backupImport.addEventListener("click", () => backupFile.click());
backupFile.addEventListener("change", async () => {
  const [file] = backupFile.files;
  if (!file) return;
  backupImport.disabled = true;
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error("Backup files can be at most 16 MiB.");
    const result = await request({ type: "import", text: await file.text() });
    sources = result.sources;
    render();
    status.textContent = "Imported " + result.added + " · skipped " + result.skipped + " duplicates.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    backupFile.value = "";
    backupImport.disabled = false;
  }
});

function clearReview(message = "") {
  pasteRevision++;
  preparedPaste = undefined;
  importPaste.disabled = true;
  checkPaste.disabled = false;
  pastePreview.textContent = message;
  pasteReview.hidden = true;
  pasteItems.replaceChildren();
}

function selectPasteLine(line) {
  const lines = pasteText.value.split("\n");
  const start = lines.slice(0, line - 1).reduce((offset, text) => offset + text.length + 1, 0);
  pasteText.focus();
  pasteText.setSelectionRange(start, start + lines[line - 1].length);
  pasteText.scrollTop = (line - 2) * parseFloat(getComputedStyle(pasteText).lineHeight);
  pasteText.scrollLeft = 0;
}

function reviewItem({ line, source, kind, firstLine, error }, keep) {
  const item = document.createElement("li");
  item.className = kind;
  const locate = document.createElement("button");
  locate.type = "button";
  locate.textContent = "Line " + line;
  locate.setAttribute("aria-label", "Select line " + line + " in pasted text");
  locate.addEventListener("click", () => selectPasteLine(line));
  const detail = document.createElement("div");
  detail.className = "source-details";
  const label = document.createElement(kind === "new" ? "label" : "span");
  if (kind === "new") {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.className = "source-selection";
    box.checked = preparedPaste.available > 0 && (!keep || keep.has(line));
    box.disabled = !preparedPaste.available;
    box.value = line;
    box.setAttribute("aria-describedby", "paste-url-" + line);
    label.className = "check-label";
    label.append(box, source.title);
  } else {
    label.textContent = error || (kind === "saved" ? "Already saved" : "Repeat of line " + firstLine);
  }
  detail.append(label);
  if (source) {
    const url = document.createElement("span");
    url.id = "paste-url-" + line;
    url.className = "domain";
    url.textContent = source.url;
    detail.append(url);
  }
  item.append(locate, detail);
  return item;
}

function selectedLines() {
  return Array.from(pasteItems.querySelectorAll("input:checked"), (box) => Number(box.value));
}

function updateReview() {
  const { reviewed, invalid, duplicates, available } = preparedPaste;
  const count = selectedLines().length;
  const summary = count + " of " + reviewed.length + " new selected · " + duplicates + (duplicates === 1 ? " duplicate" : " duplicates");
  let hint = "";
  if (invalid.length) hint = "Fix " + invalid.length + " invalid " + (invalid.length === 1 ? "line." : "lines.");
  else if (!available) hint = "List full. Remove saved sources to free space.";
  else if (reviewed.length > available) hint = "Space for " + available + " more.";
  pastePreview.textContent = summary + (hint ? "\n" + hint : "");
  importPaste.disabled = Boolean(invalid.length) || count === 0 || count > available;
}

function showReview(text, { rows, available }, keep) {
  const reviewed = rows.filter((row) => row.kind === "new");
  const invalid = rows.filter((row) => row.kind === "invalid");
  const duplicates = rows.length - reviewed.length - invalid.length;
  preparedPaste = { text, reviewed, invalid, duplicates, available };
  pasteErrors.hidden = !invalid.length;
  pasteAll.hidden = pasteNone.hidden = !reviewed.length || !available;
  pasteAll.textContent = reviewed.length > available ? "Select first " + (available === 1 ? "link" : available) : "Select all";
  pasteItems.replaceChildren(...rows.map((row) => reviewItem(row, keep)));
  pasteItems.scrollTop = 0;
  pasteReview.hidden = false;
  updateReview();
}

pasteErrors.addEventListener("click", () => selectPasteLine(preparedPaste.invalid[0].line));
pasteItems.addEventListener("change", updateReview);
function chooseFirst(count) {
  pasteItems.querySelectorAll("input").forEach((box, index) => { box.checked = index < count; });
  updateReview();
}
pasteAll.addEventListener("click", () => chooseFirst(preparedPaste.available));
pasteNone.addEventListener("click", () => chooseFirst(0));

document.querySelector("#paste-links").addEventListener("click", () => {
  pasteText.value = "";
  clearReview();
  pasteDialog.showModal();
  pasteText.focus();
});
cancelPaste.addEventListener("click", () => pasteDialog.close());
pasteDialog.addEventListener("cancel", (event) => {
  if (importing) event.preventDefault();
});
pasteDialog.addEventListener("close", () => {
  pasteText.value = "";
  clearReview();
});
pasteText.addEventListener("input", () => clearReview());
pasteText.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.isComposing) {
    event.preventDefault();
    if (!checkPaste.disabled) pasteText.form.requestSubmit();
  }
});
document.querySelector("#paste-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (checkPaste.disabled) return;
  const keep = preparedPaste?.text === pasteText.value ? new Set(selectedLines()) : null;
  clearReview("Checking links…");
  checkPaste.disabled = true;
  const revision = pasteRevision;
  const text = pasteText.value;
  try {
    const result = await request({ type: "review-links", text });
    if (revision === pasteRevision && pasteDialog.open) showReview(text, result, keep);
  } catch (error) {
    if (revision === pasteRevision) clearReview(error.message);
  } finally {
    if (revision === pasteRevision) checkPaste.disabled = false;
  }
});

importPaste.addEventListener("click", async () => {
  if (importing || !preparedPaste || preparedPaste.text !== pasteText.value) return;
  const { text, reviewed } = preparedPaste;
  const selected = selectedLines();
  importing = true;
  pasteReview.inert = pasteText.readOnly = true;
  cancelPaste.disabled = checkPaste.disabled = importPaste.disabled = true;
  try {
    const result = await request({ type: "import-reviewed-links", text, reviewed, selected });
    sources = result.sources;
    render();
    pasteDialog.close();
    status.textContent = "Imported " + result.added + " · skipped " + result.skipped + " duplicates" +
      (result.omitted ? " · left out " + result.omitted : "") + ".";
  } catch (error) {
    clearReview(error.message);
  } finally {
    importing = false;
    pasteReview.inert = pasteText.readOnly = false;
    cancelPaste.disabled = checkPaste.disabled = false;
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey &&
      !editor.open && !exportDialog.open && !pasteDialog.open && !bulkDialog.open &&
      !event.target.closest("input:not([type='checkbox']), textarea, select")) {
    event.preventDefault();
    if (showSelected) {
      showSelected = false;
      changeFilters();
    }
    filter.focus();
  }
});

resetFilters.addEventListener("click", () => {
  filter.value = stageFilter.value = "";
  changeTag("");
  filter.focus();
});

filter.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && filter.value) {
    event.preventDefault();
    event.stopPropagation();
    filter.value = "";
    changeFilters();
  }
});

function changeFilters() {
  rangeAnchor = undefined;
  render();
}

function changeTag(label) {
  chosenTag = label;
  tagSources = undefined;
  changeFilters();
}

filter.addEventListener("input", changeFilters);
tagFilter.addEventListener("change", () => changeTag(tagFilter.value ? tagFilter.selectedOptions[0].text : ""));
stageFilter.addEventListener("change", changeFilters);
sort.addEventListener("change", async () => {
  changeFilters();
  try {
    await rememberSort(chrome.storage.local, sort.value);
  } catch (error) {
    status.textContent = error.message;
  }
});
copyMarkdown.addEventListener("click", () => copy("markdown"));
copyUrls.addEventListener("click", () => copy("urls"));
copyCsv.addEventListener("click", () => copy("csv"));
previewExport.addEventListener("click", () => openExportPreview());
previewFormat.addEventListener("change", renderExportPreview);
document.querySelector("#select-export").addEventListener("click", selectExportText);
downloadExport.addEventListener("click", () => {
  const formats = {
    markdown: ["text/markdown", "md"], urls: ["text/plain", "txt"],
    csv: ["text/csv", "csv"], tsv: ["text/tab-separated-values", "tsv"],
  };
  const [type, extension] = formats[previewFormat.value];
  downloadText(exportText.value, type + ";charset=utf-8", "source-clipper." + extension);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.sources) {
    if (pasteDialog.open && !importing && (preparedPaste || checkPaste.disabled)) {
      clearReview("Saved sources changed. Check links again.");
    }
    try {
      sources = readStoredSources(changes.sources.newValue ?? []);
      const previewingSelection = exportDialog.open && selected.size > 0;
      render();
      if (previewingSelection && !selected.size) {
        exportDialog.close();
        status.textContent = "The selected sources are no longer available.";
      } else if (exportDialog.open) {
        renderExportPreview();
      }
    } catch (error) {
      status.textContent = error.message;
    }
  }
});

try {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  current = normalizeSource(tab?.url, tab?.title);
  page.textContent = current.title;
} catch (error) {
  page.textContent = error.message;
  save.disabled = true;
}

try {
  const [{ sources: initial }, order] = await Promise.all([
    request({ type: "list" }), readSort(chrome.storage.local).catch(() => "newest"),
  ]);
  sources = initial;
  sort.value = order;
} catch (error) {
  status.textContent = error.message;
}
render();

save.addEventListener("click", async () => {
  save.disabled = true;
  try {
    const result = await request({ type: "save", ...current });
    sources = result.sources;
    render();
    status.textContent = result.saved ? "Source saved." : "This source is already saved.";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    save.disabled = !current;
  }
});

save.disabled = !current;

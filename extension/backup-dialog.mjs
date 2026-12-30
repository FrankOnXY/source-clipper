import { MAX_BACKUP_BYTES, reviewBackup, sameRecordData } from "./backup.mjs";

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function fieldReview({ incoming, local, combined, first }) {
  const fields = [
    ["Tags", (item) => item.tags],
    ["Note", (item) => item.note],
    ["Reading", (item) => item.stage ?? "saved"],
    ["Pinned", (item) => item.pinned ? "Yes" : "No"],
    ["Title", (item) => item.title],
    ["Saved", (item) => item.savedAt],
  ];
  const differences = fields.filter(([, value]) => !local || !sameRecordData(value(local), value(incoming)));
  if (!differences.length) return element("span", "All fields match");
  const details = document.createElement("details");
  const count = differences.length;
  const label = local ? "Compare " + count + (count === 1 ? " field" : " fields") : "View fields";
  details.append(element("summary", label));
  details.addEventListener("toggle", () => {
    const values = document.createElement("dl");
    for (const [name, value] of differences) {
      values.append(element("dt", name));
      const show = (label, record) => {
        const cell = element("dd", label + " · ");
        const field = value(record);
        if (Array.isArray(field) && field.length) {
          const tags = document.createElement("span");
          tags.className = "tags";
          tags.append(...field.map((tag) => element("span", tag)));
          cell.append(tags);
        } else {
          cell.append(field?.length ? field : "∅");
        }
        values.append(cell);
      };
      if (local) show(first ? "First" : "Local", local);
      show("Backup", incoming);
      if (combined) show("Result", combined);
    }
    details.append(values);
  }, { once: true });
  return details;
}

function backupItem(row, available) {
  const actions = {
    new: "Add", combine: "Combine", kept: "Keep local", blocked: "Cannot combine",
    repeat: "Repeat of entry " + row.first,
  };
  const item = document.createElement("li");
  item.className = row.kind;
  const selectable = row.kind === "new" || row.kind === "combine";
  const title = row.kind === "repeat" ? row.incoming.title : row.local?.title ?? row.incoming.title;
  const label = element(selectable ? "label" : "strong", actions[row.kind] + " · " + title);
  if (selectable) {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = row.number;
    box.className = "source-selection";
    box.checked = row.kind === "new" && available > 0;
    box.disabled = row.kind === "new" && !available;
    box.setAttribute("aria-describedby", "backup-url-" + row.number);
    label.className = "check-label";
    label.prepend(box);
  }
  const url = element("span", "#" + row.number + " · " + row.incoming.url);
  url.className = "domain";
  url.id = "backup-url-" + row.number;
  item.append(label, url);
  if (row.reason) item.append(element("p", row.reason));
  item.append(fieldReview(row));
  return item;
}

export function setupBackupReview(request, accept) {
  const open = document.querySelector("#backup-import");
  const input = document.querySelector("#backup-file");
  const dialog = document.querySelector("#backup-dialog");
  const list = document.querySelector("#backup-items");
  const summary = document.querySelector("#backup-summary");
  const selectNew = document.querySelector("#backup-new");
  const clear = document.querySelector("#backup-clear");
  const refresh = document.querySelector("#backup-refresh");
  const cancel = document.querySelector("#backup-cancel");
  const apply = document.querySelector("#backup-apply");
  const undo = document.querySelector("#undo-backup");
  const status = document.querySelector("#status");
  let review;
  let lastMerge;
  let writing = false;

  function updateSummary() {
    const { rows, available, newCount } = review;
    const additions = list.querySelectorAll(".new input:checked").length;
    const updates = list.querySelectorAll(".combine input:checked").length;
    const skipped = rows.length - additions - updates;
    summary.textContent = rows.length
      ? additions + " new · " + updates + " to combine · " + skipped + " skipped"
      : "This backup contains no sources.";
    if (newCount > available) {
      summary.textContent += "\nSpace for " + available + (available === 1 ? " new source." : " new sources.");
    }
    apply.disabled = additions > available || additions + updates === 0;
  }

  async function show(text) {
    const previous = review;
    const { sources: before } = await request({ type: "list" });
    if (previous && (!dialog.open || previous !== review)) return;
    const { rows, available } = reviewBackup(before, text);
    const newCount = rows.filter((row) => row.kind === "new").length;
    review = { before, text, rows, available, newCount };
    refresh.hidden = true;
    selectNew.hidden = !newCount || !available;
    selectNew.textContent = newCount <= available ? "Select new" : "Select first " + available;
    if (newCount > available && available === 1) selectNew.textContent = "Select first new entry";
    clear.hidden = selectNew.hidden && !rows.some((row) => row.kind === "combine");
    list.replaceChildren(...rows.map((row) => backupItem(row, available)));
    list.scrollTop = 0;
    updateSummary();
    if (!dialog.open) dialog.showModal();
    cancel.focus();
  }

  function invalidate(message) {
    list.replaceChildren();
    clear.hidden = selectNew.hidden = apply.disabled = true;
    summary.textContent = message;
    refresh.hidden = false;
    refresh.focus();
  }

  open.addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const [file] = input.files;
    if (!file) return;
    open.disabled = true;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("Backup files can be at most 16 MiB.");
      await show(await file.text());
    } catch (error) {
      status.textContent = error.message;
    } finally {
      input.value = "";
      open.disabled = false;
    }
  });

  list.addEventListener("change", updateSummary);
  selectNew.addEventListener("click", () => {
    list.querySelectorAll(".new input").forEach((box, index) => { box.checked = index < review.available; });
    updateSummary();
  });
  clear.addEventListener("click", () => {
    list.querySelectorAll("input").forEach((box) => { box.checked = false; });
    updateSummary();
  });
  refresh.addEventListener("click", async () => {
    refresh.disabled = true;
    try {
      await show(review.text);
    } catch (error) {
      summary.textContent = error.message;
    } finally {
      refresh.disabled = false;
    }
  });
  cancel.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", (event) => {
    if (writing) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    review = undefined;
    list.replaceChildren();
  });

  apply.addEventListener("click", async () => {
    const { text, before } = review;
    const selected = Array.from(list.querySelectorAll("input:checked"), (box) => Number(box.value));
    const plan = { text, before, selected };
    writing = dialog.inert = true;
    try {
      const result = await request({ type: "merge-backup", ...plan });
      lastMerge = { plan, after: result.sources };
      undo.hidden = false;
      accept(result.sources);
      dialog.close();
      status.textContent = "Imported " + result.added + " · combined " + result.combined + " · skipped " + result.skipped + ".";
    } catch (error) {
      dialog.inert = false;
      invalidate(error.message);
    } finally {
      writing = dialog.inert = false;
    }
  });

  function forgetMerge() {
    lastMerge = undefined;
    undo.hidden = true;
  }

  undo.addEventListener("click", async () => {
    undo.disabled = true;
    try {
      const result = await request({ type: "undo-backup", ...lastMerge.plan });
      forgetMerge();
      accept(result.sources);
      status.textContent = "Backup merge undone.";
      open.focus();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      undo.disabled = false;
    }
  });

  return (current) => {
    if (lastMerge && !sameRecordData(lastMerge.after, current)) forgetMerge();
    if (review && dialog.open && !writing && !sameRecordData(review.before, current)) {
      invalidate("Saved sources changed. Review the backup again.");
    }
  };
}

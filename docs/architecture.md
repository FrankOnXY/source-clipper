# How Source Clipper handles a source

This guide describes [0.5.0](https://github.com/FrankOnXY/source-clipper/tree/v0.5.0).
The extension runs in a desktop Chrome profile. The toolbar popup owns the
current view. The Manifest V3 service worker owns collection updates.

```text
Active tab ── title and URL ──► popup.mjs ◄──► clipboard / local files
                                  │  ▲
                  runtime message │  │ result or error
                                  ▼  │
                               worker.mjs
                                  │  ▲
                     one request  │  │ stored records
                       at a time  ▼  │
                       chrome.storage.local
                         sources · preferredSort
```

The diagram shows the collection path. The popup reads and writes the
separate `preferredSort` key directly through [preferences.mjs](../extension/preferences.mjs).

## A capture from click to storage

1. The [manifest](../extension/manifest.json) grants `activeTab` and `storage`.
   [popup.mjs](../extension/popup.mjs) queries the active tab when opened.
   **Save current page** sends the title and URL to the worker.
2. [worker.mjs](../extension/worker.mjs) accepts messages from the extension
   and queues operations in order. Each request reads the latest stored array.
   A rejected request returns an error and leaves the queue usable.
3. [sources.mjs](../extension/sources.mjs) normalizes HTTP and HTTPS URLs
   and removes known tracking parameters. [records.mjs](../extension/records.mjs)
   checks record fields. A duplicate URL leaves the existing record intact.
   A new record receives a capture timestamp and goes first in the list.
4. The popup renders the result and listens for storage changes. Search,
   filters, selected URLs and the last removal live in the popup. Closing
   it discards that temporary state. The collection and sort order persist.

## What each operation can change

| Operation | Scope and owner |
| --- | --- |
| Search or export | [search.mjs](../extension/search.mjs) selects the visible results if the selection is empty. Otherwise it includes every selected URL, even those hidden by filters. Export formatters do not write the collection. |
| Edit selected | The popup snapshots the URLs. [bulk.mjs](../extension/bulk.mjs) validates the batch before the worker writes changed records together. |
| Import links | [import-list.mjs](../extension/import-list.mjs) parses pasted citations or URLs. Preview counts additions and duplicates. Import recalculates the merge against current storage. |
| JSON backup | [backup.mjs](../extension/backup.mjs) serializes the full collection. Restore checks the format and records, then merges by URL within the 500-source limit. |

## Dependencies and boundaries

Chrome runs the modules in the unpacked extension. Node.js, ESLint and the
Chrome test driver are development tools. [Python packaging](../scripts/package.py)
assembles the extension files and license into the install ZIP. The website
and test fixtures stay outside it.

A downloaded backup is a separate copy of private data. See the
[security design](security-design.md) for input and export rules and
[recovery instructions](upgrade.md) for moving collections between profiles.

## Changes in 0.6.0

The [selection module](../extension/selection.mjs) works on a set of URLs owned by the popup. The popup can suspend filters for review without changing saved records. Closing it discards the selection. The worker still validates each requested edit. See [selection controls](selection.md) for examples.

## Pasted link review in development builds

The service worker classifies each nonblank, noncomment line by normalized
URL. Saved entries take precedence. Among new entries, the first occurrence
supplies the title. The popup holds the paste, review and selection only
while the dialog is open. It clears the review when either the text or the
saved collection changes and ignores late responses from older checks.

On import, the worker reparses the text against current storage, compares
the reviewed candidates by line number, URL and title, and validates the
selected line numbers and remaining capacity. It builds the new records
from the parsed text in input order and issues one storage update. The
[worker tests](../tests/worker.test.mjs) cover malformed selections,
concurrent collection changes and preservation of existing notes. See
[Chrome smoke tests](../tests/chrome-smoke.mjs) for the popup workflow.

## JSON backup review in development builds

The [backup dialog](../extension/backup-dialog.mjs) checks the local file
against a snapshot from the worker. It displays normalized records and
keeps matched URLs unselected until explicitly chosen. Within a file, the
first occurrence of a normalized URL owns the candidate. Later occurrences
can be compared with it. Combinations preserve local titles and timestamps,
deduplicate tags, append notes separated by a blank line and keep the
furthest reading stage and either pin. An incoming note already present as
a complete block is skipped.

The worker [recomputes the selection](../extension/backup.mjs) from the
file, the original records and the selected entry numbers. A changed
collection, invalid file or invalid selection stops the operation before
its single storage write. The popup retains the latest merge plan in memory
for undo. The worker replays the plan and compares the result with current
storage before restoring the original records in order. Closing the popup
discards the plan. No undo history is written to storage.

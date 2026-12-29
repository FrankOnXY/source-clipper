# Source Clipper release notes

To update an unpacked installation, replace the files in the **same directory**
and select **Reload** on `chrome://extensions`. Before moving the directory or
uninstalling, download a JSON backup in 0.3.0 or later. On older versions,
clear the filter and copy the full list of URLs first.

## [0.6.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.6.0) · Review selected sources

[Build and review selections](docs/selection.md) across filters, select ranges with Shift and inspect the scope of a bulk edit or export. These selection controls require no additional browser permissions or storage migration.

When a long title is shortened to 300 characters, a space at the cutoff is now trimmed immediately. This keeps the title consistent when it is exported and restored. Existing backups remain compatible.

The source and release files for this version have [signature verification instructions](docs/signatures.md). Review the [upgrade guide](docs/upgrade.md) before changing your installation.

## [0.5.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.5.0) · Edit a selection

Use **Edit selected** to change reading status, pin or unpin sources, or add a
tag without replacing existing tags. The extension validates the entire batch
before saving it in one write. If a source cannot accept the new tag, the
collection stays unchanged.

**Before applying an edit**, check the selection count. Filters can hide
selected sources, and those sources still receive the edit.

## [0.4.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.4.0) · Manage a reading queue

- Mark sources as saved, reading or completed. Pin priorities, filter by
  reading status and keep the chosen sort order across popup sessions.
- Paste URLs or Markdown citations and review duplicates before importing.
  Download exports from the preview or choose TSV for a spreadsheet with
  reading status and pin columns.
- Read UTF-8 backups with a byte-order mark and stop writes when the stored
  collection is malformed.

Existing entries without a reading status or pin appear as saved and unpinned.
Use TSV if your spreadsheet needs the new fields.

## [0.3.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.3.0) · Annotate and back up sources

- Edit titles, add tags and notes, search annotations and preview exports.
  CSV joins Markdown and plain URLs as an export format.
- Undo the most recent removal while the popup remains open. Back up the
  collection as JSON and merge it into another profile, keeping existing
  entries when URLs match.

Version 0.2.0 entries remain readable without a migration. Collections have a
500-source limit. **Export scope changed** — a selection takes precedence over
the filter, including selected sources outside the visible results. Clear the
selection to export only the filtered list.

## [0.2.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.2.0) · Install a tested ZIP

The release workflow now tests the packaged extension in Chrome before
publishing the ZIP. Toolbar and popup icons help identify Source Clipper.
English and Simplified Chinese instructions cover installation and updates.
The saved link format and extension permissions are unchanged.

## [0.1.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.1.0) · Capture and cite

The first release saves the active page’s title and URL in the current Chrome
profile. It removes common tracking parameters, checks for duplicate URLs,
filters by title or URL and copies matching sources as Markdown or plain URLs.
Load the extracted extension directory in desktop Chrome to get started.

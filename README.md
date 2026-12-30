<img src="extension/icons/icon-128.png" width="80" height="80" alt="Source Clipper icon">

# Source Clipper

[![CI](https://github.com/FrankOnXY/source-clipper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FrankOnXY/source-clipper/actions/workflows/ci.yml)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/19008/badge)](https://www.bestpractices.dev/en/projects/19008/passing)
[![Latest release](https://img.shields.io/github/v/release/FrankOnXY/source-clipper)](https://github.com/FrankOnXY/source-clipper/releases/latest)
[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)](https://developer.chrome.com/docs/extensions/)
[![MIT license](https://img.shields.io/github/license/FrankOnXY/source-clipper)](LICENSE)

[Project website](https://frankonxy.github.io/source-clipper/) · [简体中文](README.zh-CN.md) · [Releases](https://github.com/FrankOnXY/source-clipper/releases) · [Issue tracker](https://github.com/FrankOnXY/source-clipper/issues)

[Contributing](CONTRIBUTING.md) · [Security policy](SECURITY.md) · [Release notes](CHANGELOG.md) · [Quality checks](docs/quality-checks.md)

[Architecture](docs/architecture.md) · [Security evidence](docs/assurance.md) · [Upgrade guide](docs/upgrade.md) · [Maintenance](docs/maintenance.md) · [Roadmap](docs/roadmap.md)

[Governance](GOVERNANCE.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Verify release signatures](docs/signatures.md)

Source Clipper is a Chrome extension for collecting and exporting source links while researching an article, report, or post. Save web sources on demand, annotate and prioritize them as you read, and export them as Markdown citations, plain URLs, CSV or TSV. The collection stays in the browser profile.

<img src="docs/media/popup.png" width="420" alt="Source Clipper in Chrome showing a saved source list and export controls">

## Install

Use a current version of desktop Chrome. The install ZIP is available from [GitHub Releases](https://github.com/FrankOnXY/source-clipper/releases/latest).

1. Download and extract the ZIP.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the extracted directory containing `manifest.json`.
4. Open an HTTP or HTTPS page and pin Source Clipper to the toolbar for quick access.

For a source checkout, select `extension/` in step 3. To update an unpacked installation, replace the contents of its existing directory and select **Reload** on the Chrome extensions page.

## Collect and export

1. Open a source page and select the toolbar icon. Click **Save current page** to save its title and URL. Source Clipper removes common tracking parameters and uses the resulting URL to check for duplicates.
2. Select **Edit** to refine the title, add a note or assign tags, one per line. Set a reading status or pin a high-priority source. A source can have up to 12 tags and a note of up to 2,000 characters.
3. Search across titles, URLs, tags and notes. Press **/** in the popup to focus search. Filter by tag or reading status, and sort by pinned priority or the other available orders.
4. Choose **Copy Markdown**, **Copy URLs**, or **Copy CSV**. With a selection, the extension exports the selected sources, including any currently hidden by filters. With no selection, it exports the displayed results. Use **Preview** to inspect the text or download a file. TSV includes the reading status and pinned columns.
5. **Remove** deletes a source. **Undo removal** can recover the latest removal while the popup remains open.

Use **Edit selected** to change reading status, pin or unpin entries, or add a tag. The dialog shows the selection size. A selection can include sources hidden by the current filters.

## Work across filters

These controls require Source Clipper 0.6.0 or later. If the latest release is older, load the [extension directory](extension) from this checkout in a separate Chrome profile to try them with sample data.

1. Filter by a tag and choose **Select results**. Switch tags and select additional sources.
2. Turn on **Selected only** to review the full selection. Turn it off to restore the previous filters.
3. Check the export with **Preview** or review the targets in **Edit selected**. See [selection and bulk editing](docs/selection.md).

## Import a reading list

Open **Back up or restore → Paste links**. Paste plain URLs or Source Clipper Markdown
citations, one per line. Select **Check links** to see new and duplicate counts, then
select **Import links** to add the new entries.

### Review individual links (development build)

The development build adds a local review step for up to 500 pasted links.
Checking a list does not open the links or change the collection.

1. Select **Check links** or press **Ctrl+Enter** (**⌘+Enter** on macOS). Each row shows the cleaned URL or an error. **Already saved** marks a URL in your collection. **Repeat of line** points to the first new entry with the same cleaned URL.
2. Select **First error** or a line number to highlight the original text. Correct or remove all invalid lines, then check again. Editing the text or changing the saved collection clears the review.
3. Choose the new entries to keep. Press **Space** on a checkbox to toggle it. If storage is nearly full, use **Select first** to fit the remaining slots or choose individual links. Rechecking keeps your selection only while both the text and the saved collection stay unchanged.
4. Select **Import links** to save the checked entries in their original order. Existing notes and titles stay intact. Press **Esc** before importing to discard the review.

## Back up or move a collection

Open **Back up or restore → Download JSON** to back up the entire collection, including tags, notes and capture dates. Use **Merge JSON backup** in the destination profile. The extension validates the file before writing, keeps existing entries when URLs match, and reports new and skipped entries. The collection holds up to 500 sources.

To update an unpacked installation and keep its profile data, retain the installation directory, replace its files, and select **Reload** on the Chrome extensions page. Keep a backup before moving the directory or uninstalling.

### Review a JSON merge (development build)

1. Choose **Merge JSON backup** and open a version 1 backup. Review the entries before saving. Only new URLs are preselected. When a URL occurs more than once in the file, only its first entry is eligible.
2. Expand **Compare** on a matching URL to see the local values, backup values and proposed result. Select **Combine** for each match you want to update. Source Clipper keeps the local title and capture date, adds missing tags, appends a distinct note, keeps either pin and uses the furthest reading stage. If a combination would exceed 12 tags or 2,000 note characters, that entry stays unchanged.
3. Adjust the selection with the checkboxes. If the collection is nearly full, **Select first** chooses the new entries that fit, in file order. Existing matches use no additional slots. Select **Merge selected** to apply the changes, or press **Esc** to cancel.
4. If the collection changes during review, select **Review again** and check the new selection. **Undo merge** restores the previous collection while the popup remains open and no subsequent collection change has occurred.

## Data and permissions

| Chrome permission | Purpose |
| --- | --- |
| `activeTab` | Temporarily reads the title and URL of the current page after the user opens the extension. |
| `storage` | Keeps saved sources in `chrome.storage.local` for the current browser profile. |

The extension uses local storage. It runs without host permissions, analytics, accounts, or background network requests. The JSON backup may contain private URLs or notes, so store it as you would the original research.

## Development and releases

The extension files live in `extension/`. Development requires Node.js 22.x (22.18.0 or newer) or Node.js 24+ and Python 3 for packaging.

```sh
npm ci --ignore-scripts
npm test
CHROME_PATH="/path/to/chrome" npm run test:chrome
python3 scripts/package.py
```

Run `npm run test:coverage` to write `lcov.info` for the extension modules loaded by the unit tests. This report excludes the separate Chrome test. CI publishes it to Codecov for pushes to `main` and same-repository pull requests from contributors.

The browser test uses a temporary Chrome profile and a local test page. GitHub Actions checks the unit tests, validates that two builds produce the same ZIP, and tests toolbar capture, editing, search, selection, export, undo and JSON backup using the unpacked release ZIP. Run `CHROME_PATH="/path/to/chrome" npm run test:statements` to include every extension script and the popup in the statement report. A matching version tag publishes the tested ZIP, source archive and SHA256SUMS with Sigstore attestations.

See the [earlier 50-round change record](docs/iterations-50.md) and [acceptance criteria](docs/quality.md).

Report issues with the Chrome version, the steps to reproduce, and a public example URL where applicable. The extension is available under the [MIT License](LICENSE).

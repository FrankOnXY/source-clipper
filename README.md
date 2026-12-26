<img src="extension/icons/icon-128.png" width="80" height="80" alt="Source Clipper icon">

# Source Clipper

[![CI](https://github.com/FrankOnXY/source-clipper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FrankOnXY/source-clipper/actions/workflows/ci.yml)
[![Latest release](https://img.shields.io/github/v/release/FrankOnXY/source-clipper)](https://github.com/FrankOnXY/source-clipper/releases/latest)
[![Chrome Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)](https://developer.chrome.com/docs/extensions/)
[![MIT license](https://img.shields.io/github/license/FrankOnXY/source-clipper)](LICENSE)

[简体中文](README.zh-CN.md) · [Releases](https://github.com/FrankOnXY/source-clipper/releases) · [Issue tracker](https://github.com/FrankOnXY/source-clipper/issues)

Source Clipper is a Chrome extension for collecting and exporting source links while researching an article, report, or post. It saves the active page on demand, organizes distinct links in a local list, and copies a filtered selection as Markdown citations or plain URLs.

<img src="docs/media/popup.png" width="390" alt="Source Clipper in Chrome showing a saved source list and export controls">

## Install

Use a current version of desktop Chrome. The install ZIP is available from [GitHub Releases](https://github.com/FrankOnXY/source-clipper/releases/latest).

1. Download and extract the ZIP.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the extracted directory containing `manifest.json`.
4. Open an HTTP or HTTPS page and pin Source Clipper to the toolbar for quick access.

For a source checkout, select `extension/` in step 3. To update an unpacked installation, replace the contents of its existing directory and select **Reload** on the Chrome extensions page.

## Use

1. Open a source page and select the toolbar icon.
2. Click **Save current page**. Source Clipper removes common tracking parameters before saving, so saving the same normalized URL twice creates a single entry.
3. Enter part of a title or URL in **Filter sources** when you need a subset.
4. Select **Copy Markdown** for a linked list or **Copy URLs** for one URL per line. Clear the filter to export the full list.

Exports use saved page titles, for example `- [Markdown specification](<https://spec.commonmark.org/>)`. Use **Remove** to delete individual entries.

## Data and permissions

| Chrome permission | Purpose |
| --- | --- |
| `activeTab` | Temporarily reads the title and URL of the current page after the user opens the extension. |
| `storage` | Keeps saved sources in `chrome.storage.local` for the current browser profile. |

The extension has no host permissions, analytics, accounts, or network requests. The list is local to the Chrome profile. Copy an export before migrating profiles or removing the extension if you need to retain the list.

## Development and releases

The extension files live in `extension/`. Development requires Node.js 22.12 or later and Python 3 for packaging.

```sh
npm ci --ignore-scripts
npm test
CHROME_PATH="/path/to/chrome" npm run test:chrome
python3 scripts/package.py
```

The browser test uses a temporary Chrome profile and a local test page. GitHub Actions checks the unit tests, validates that two builds produce the same ZIP, and tests toolbar capture, filtering, and export using the unpacked release ZIP. A Git tag matching the manifest version publishes the tested ZIP to GitHub Releases.

Report issues with the Chrome version, the steps to reproduce, and a public example URL where applicable. The extension is available under the [MIT License](LICENSE).

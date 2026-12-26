# Source Clipper

A Chrome extension for collecting sources while researching an article or post.
Save the current tab, filter saved sources by title or URL, and copy the list as
Markdown or plain URLs.

## Install

1. Download and extract the ZIP, or clone this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Select **Load unpacked**, then choose the extracted folder that contains
   `manifest.json`. If you cloned the repository, choose `extension/`.
4. Open a web page, click **Source Clipper** in the toolbar, and choose **Save source**.

The copy buttons export the filtered list. The extension removes common tracking
parameters before saving, so the same source only appears once.

## Privacy

Links and page titles are stored in this browser profile. The extension reads the
active tab when you open the popup and stores an entry when you click save. It
has no host permissions, analytics, accounts, or network requests.

## Development

Run the URL and Markdown tests with Node.js:

```sh
node --test tests/sources.test.mjs
```

The toolbar test uses a disposable Chrome profile, `puppeteer-core`, and a local
fixture page:

```sh
npm install --no-save --no-package-lock puppeteer-core@26.3.0
CHROME_PATH="/path/to/chrome" node tests/chrome-smoke.mjs
```

Build an unpacked-install ZIP with Python 3:

```sh
python3 scripts/package.py
```

Source Clipper is released under the MIT license.

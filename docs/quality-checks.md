# Source Clipper quality checks

Use Node.js 22.x (22.18.0 or newer) or Node.js 24 and later. Python 3 builds
the ZIP. Run these commands at the repository root.

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run test:coverage
```

## Static analysis

[ESLint](../eslint.config.mjs) checks the extension, its tests and the lint
configuration. The recommended rules catch undefined names, unused variables
and invalid control flow. Additional rules reject dynamic code evaluation,
script URLs and HTML insertion through `innerHTML`, `outerHTML` or
`insertAdjacentHTML`. Render imported text and page titles with DOM text nodes.

The warning budget is zero. Fix findings before merging. Document a false
positive on the affected line and include a test for the intended behavior.
For example, the [spreadsheet export check](../extension/sources.mjs) explicitly
matches leading control bytes because a formula marker can follow them.
A [CSV and TSV regression test](../tests/sources.test.mjs) covers this exception.
ESLint rejects unused suppression directives. A separate [branch check](../.github/workflows/branch-lint.yml) runs the same lint command on pushes outside `main`.

## Tests and coverage

The [module tests](../tests/) use Node's test runner and strict assertions.
The [round-trip test](../tests/round-trip.test.mjs) generates 630 combinations
of title lengths and characters, citation escapes, URL forms and reading
stages. For each case it checks that backup and restore preserve the normalized
record and that Markdown reimport preserves the title and URL. A failing
assertion gives a reproducible case index. To run that test alone, use
`node --test tests/round-trip.test.mjs`.

The coverage script writes `lcov.info` and fails below 90% lines, 85% branches
or 90% functions across the extension modules loaded by the Node tests.
The popup and the separate Chrome test are outside these figures. Add cases
for new branches, including invalid input and the effect on existing storage.

## Testing the packaged extension

Run the following in a fresh checkout with a Chrome executable that supports
extension testing. Use an empty output directory because the packager creates
a new archive and refuses to overwrite an existing one.

```sh
python3 scripts/package.py --output dist/check.zip
unzip -t dist/check.zip
unzip -q dist/check.zip -d dist/check
CHROME_PATH="/path/to/chrome" CLIPPER_EXTENSION_PATH="$PWD/dist/check" npm run test:chrome
```

The [Chrome test](../tests/chrome-smoke.mjs) uses a temporary profile and a
local fixture page. It exercises toolbar capture, editing, filtering, selection,
clipboard export, deletion recovery and backup import and download.

[CI](../.github/workflows/ci.yml) runs on pull requests, pushes to `main` and
version tags. Node 22 enforces coverage. The Node 24 job runs lint, syntax
checks, tests and the packaged browser test. It also compares two independent
builds byte for byte. A release requires both jobs to succeed and the tag to
match the manifest version. The publishing job verifies the archive checksum
again before upload.

## Install archive review

From a checkout with a fresh output path, run

```sh
python3 scripts/package.py --output candidate.zip
python3 scripts/check_package.py candidate.zip
python3 scripts/check_docs.py
```

The archive must contain exactly the reviewed extension files and license, with the same bytes as the checkout. The check also reviews the declared access in the packaged manifest. Review [the inventory](../scripts/check_package.py) when adding a runtime file. The documentation check resolves local Markdown links offline.

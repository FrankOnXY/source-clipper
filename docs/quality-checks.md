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
configuration, including the statement coverage script. ESLint and the Stylistic
plugin enforce two-space indentation, semicolons and camelCase identifiers.
Property names from external APIs can retain their original spelling.
The recommended rules catch undefined names, unused variables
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

The Node-only `npm run test:coverage` script writes `lcov.info` and fails below 90% lines, 85% branches
or 90% functions across the extension modules loaded by the Node tests.
The popup and the separate Chrome test are outside these figures. Add cases
for new branches, including invalid input and the effect on existing storage.
For example, the [upgrade regression](../tests/reading.test.mjs) reads a legacy
8,193-character URL, checks that pasting either export format fails without
writing to storage, then verifies a complete JSON restore.

## Testing the packaged extension

Run the following in a fresh checkout with a Chrome executable that supports
extension testing. Use an empty output directory because the packager creates
a new archive and refuses to overwrite an existing one.

```sh
python3 scripts/package.py --output dist/check.zip
unzip -t dist/check.zip
unzip -q dist/check.zip -d dist/check
export CHROME_PATH="/path/to/chrome"
export CLIPPER_EXTENSION_PATH="$PWD/dist/check"
npm run test:chrome
npm run test:statements
```

The [Chrome test](../tests/chrome-smoke.mjs) uses a temporary profile and a
local fixture page. It exercises toolbar capture, editing, filtering, selection,
clipboard export, deletion recovery and backup import and download.

## Full extension statement coverage

The [statement check](../scripts/statement-coverage.mjs) copies the extracted
extension to a temporary directory. If `CLIPPER_EXTENSION_PATH` is absent,
it copies `extension/` directly. Istanbul instruments every shipped JavaScript
file in that copy and starts all counters at zero. The Node tests run against
the copy. A separate Chrome run collects counters from the popup and the
service worker. The script merges counts by source path, so a statement
exercised in several contexts counts once toward the covered total.

The check requires both browser contexts and at least **80% of statements**
across all extension JavaScript, including files that were never loaded.
It writes `coverage-summary.json` and `lcov.info` under
`node_modules/.cache/statement-coverage/`. The CI artifact is named
`extension-statement-coverage`. Neither test instrumentation nor reports
are included in the install ZIP. The original Chrome test still exercises
the unmodified package.

The 0.6.0 review run with Node 22 and Chrome 159 covered **727 of 790
statements (92.02%)** across all ten extension scripts, including 433 of
481 popup statements (90.02%). The Chrome test removes the last matching
tag during selection review and verifies that the restored filter stays
active until the user clears it. PR and main runs retain the CI artifact for
seven days. Tag runs skip the upload.

To regenerate a historical report, start with a fresh checkout of the exact
tag or commit. Run `unset CLIPPER_EXTENSION_PATH` to clear any path left by a
previous test, then run `npm ci --ignore-scripts` in that checkout. Follow
[Testing the packaged extension](#testing-the-packaged-extension) to rebuild
and extract the ZIP, set the path to that fresh copy and run both tests.
Reusing a previous extraction can measure a different revision.

## Continuous integration

[CI](../.github/workflows/ci.yml) runs on pull requests, pushes to `main` and
version tags. Node 22 enforces module coverage. The Node 24 job runs lint, syntax
checks, tests, the packaged browser test and full extension statement coverage. It also compares two independent
builds byte for byte. A release requires both jobs to succeed and the tag to
match the manifest version. The publishing job verifies the archive checksums
again before signing and uploading the source archive and ZIP. See [signature verification](signatures.md) and the [regression review](regressions.md).

## Install archive review

From a checkout with a fresh output path, run

```sh
python3 scripts/package.py --output candidate.zip
python3 scripts/check_package.py candidate.zip
python3 scripts/check_docs.py
```

The archive must contain exactly the reviewed extension files and license, with the same bytes as the checkout. The check also reviews the declared access in the packaged manifest. Review [the inventory](../scripts/check_package.py) when adding a runtime file. The documentation check resolves local Markdown links offline.

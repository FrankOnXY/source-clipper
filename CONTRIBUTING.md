# Contributing to Source Clipper

See [project governance](GOVERNANCE.md) for decisions and responsibilities. Follow our [code of conduct](CODE_OF_CONDUCT.md) in project discussions.

## Start with the right channel

- Download a [release](https://github.com/FrankOnXY/source-clipper/releases) or follow the [installation guide](README.md#install).
- Search [GitHub Issues](https://github.com/FrankOnXY/source-clipper/issues) before opening a report. Include the extension and Chrome versions, operating system, steps, expected result and actual behavior. Use a synthetic page and sample URLs instead of a personal reading list.
- For a feature request, describe a task you cannot complete today, the outcome you want and any compatibility constraints. Discuss large changes in an issue before starting work.
- Send potential vulnerabilities through the [private reporting process](SECURITY.md). Leave private data, credentials and unpublished security details out of issues, tests and logs.

## Set up a checkout

Use Node.js 22.x (22.18.0 or newer) or Node.js 24+ and Python 3.10 or later. From the repository root, run

```sh
npm ci --ignore-scripts
npm run lint
npm test
npm run test:coverage
python3 scripts/build_site.py dist/site
```

The website build expects a fresh output directory. For popup or service worker changes, follow the [browser test instructions](README.md#development-and-releases) with a compatible Chrome executable. Use synthetic records and a disposable profile. Keep permissions narrow and explain any changes to the manifest or stored data format.

## Coding conventions

Use two spaces, semicolons and camelCase identifiers in ES modules. Prefer named exports for operations and uppercase constants for shared limits. Keep list transformations independent of Chrome APIs. Route collection writes through the worker. Assign page text with DOM methods and render it as text.

Run `npm run lint`. The [ESLint configuration](eslint.config.mjs) rejects undeclared globals, dynamic code generation, HTML insertion and unused suppressions. Reviewers check naming, module boundaries, keyboard behavior and permissions separately.

Use [EditorConfig](.editorconfig) for file defaults. Run `python3 scripts/check_docs.py` to check local documentation links.

## Tests for changes

Every major feature must include automated tests in the same pull request. Cover the normal workflow and a meaningful failure or boundary case. For example, a bulk edit test can verify that selected records change together and an invalid edit leaves storage untouched. See [the worker tests](tests/worker.test.mjs). For a bug fix, add a regression test when practical and explain what failed before the fix.

## Submit a pull request

1. Fork the repository, create a focused branch from the latest `main` and keep unrelated formatting out of the diff.
2. Follow the coding conventions above. Run the [quality checks](docs/quality-checks.md) and fix warnings. A necessary exception must be narrow and include its reason next to the code.
3. Update the English and Chinese user guides where behavior changes. Record user-visible changes, compatibility and upgrade steps in [the release notes](CHANGELOG.md).
4. Open a pull request against `main`. Describe what changed, link the relevant issue and list the tests you ran. Include a small example for changes to user-visible output. Address review feedback and wait for the automated checks to pass.

Contributions must be compatible with the [MIT license](LICENSE). Submit only material you are entitled to contribute.

## Release checklist

Before publishing, verify that static analysis, tests, coverage and packaging pass on the proposed release revision. Review diagnostic exceptions, check the artifacts against the version tag and verify the download instructions. Include any public advisory identifiers for security fixes in the release notes.

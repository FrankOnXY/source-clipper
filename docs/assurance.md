# Source Clipper security assurance case

## Scope and assumptions

The user wants saved URLs and notes to stay under their control. A web page can supply misleading text. An imported backup may be malformed, and filters can hide targets during a bulk edit. Protect the collection, the accuracy of exports and the separation between web content and the extension. Trust Chrome, the installed extension and the user's local profile. Other software with access to that profile or a downloaded backup is outside this argument.

## Requirements, boundaries and evidence

| What must hold | How the implementation supports it | How to check |
| --- | --- | --- |
| Capture should require a user action and limited privileges. | The [manifest](../extension/manifest.json) requests temporary tab access and local storage. The popup reads a tab on demand. There is no persistent host grant. | [Source tests](../tests/sources.test.mjs) check manifest permissions. The [package check](../scripts/check_package.py) checks the ZIP that is actually installed. |
| Page text must remain data in the popup and exports. | [URL normalization](../extension/sources.mjs) accepts HTTP and HTTPS without embedded credentials. The [popup](../extension/popup.mjs) builds text nodes. The formatter escapes Markdown metacharacters and guards formula-like prefixes in spreadsheet exports. | Source tests exercise URL rejection, literal titles, control bytes and quoted cells. [ESLint](../eslint.config.mjs) rejects HTML insertion and dynamic code generation. |
| Invalid imports and edits must preserve existing records. | At the message boundary, the [worker](../extension/worker.mjs) checks the sender ID, serializes requests, validates changes and checks capacity before writing. [Backup parsing](../extension/backup.mjs) bounds input size. | [Worker tests](../tests/worker.test.mjs) cover concurrent events, rejected imports, duplicate URLs and validation failures affecting a single member of a selection. |
| Hidden rows should not lead to unintended bulk edits or wider exports. | [Selection state](../extension/selection.mjs) uses URLs, independent of visible row positions. The popup exposes hidden counts and a target list. Losing all selected records closes an open selection preview. | [Selection tests](../tests/selection.test.mjs) cover sorting, filters and ranges. The [packaged Chrome test](../tests/chrome-smoke.mjs) exercises the review and export dialogs. |

## Limits and revalidation

Least privilege limits what the popup can read. Validation at the worker protects against accidental or inconsistent requests. Treating page input as text addresses common markup injection errors. The scope review depends on the user's choices. Removing tracking fields does not remove every private query parameter. A link can still lead to an unsafe destination. Backups and clipboard data are readable, and spreadsheet import settings vary.

Run `npm run lint`, `npm test` and the [packaged Chrome check](quality-checks.md) when changing permissions, message handling, rendering or exports. Use a disposable profile with invented records. See [design details](security-design.md) and [private reporting](../SECURITY.md). This document records the project's own reasoning and test evidence.

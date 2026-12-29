# Regression test review

**2026-12-30 · 11 of 17 fixes covered (64.7%)**. The six-month review
window starts on 2026-06-30. The first commit is dated 2026-12-27, so the
review covers the entire history through [223c72a](https://github.com/FrankOnXY/source-clipper/commit/223c72a)
and the paused tag filter correction in the 0.6.0 review.
This exceeds the 50% threshold for
[OpenSSF Silver](https://www.bestpractices.dev/en/criteria/1#regression_tests_added50).

## Counting method

The baseline review covered 122 non-merge commits and five merge summaries.
Include additional corrections made during PR review. Count each distinct correction to extension behavior
once, including data handling and popup edge cases fixed during development.
Combine multiple commits that address one symptom. Count coverage only when
an automated assertion exercises the corrected behavior. A test added later
qualifies. A related feature test or a wait for the UI to initialize alone
does not qualify. Dates are Git commit dates, not dates of publication.

Test names below are in [sources](../tests/sources.test.mjs),
[reading](../tests/reading.test.mjs) or the
[Chrome popup test](../tests/chrome-smoke.mjs). A dash marks a gap.

## 2026-12-27

| Fix | Corrected behavior | Automated evidence |
| --- | --- | --- |
| `d0d1c53` | Check raw and normalized URL lengths | sources · `rejects oversize raw and percent-encoded captures` |
| `d25520d` | Keep Unicode code points intact at the title limit | sources · `preserves the full final emoji at the title size boundary` |
| `44aea2a` | Preserve literal punctuation in citation titles | sources · `exports Markdown metacharacters as literal title text` |
| `48de49c`, `9d0d1c2` | Keep Save disabled during initialization | — Chrome waits until enabled but does not check the earlier disabled state |
| `bedbd82` | Restore focus after row replacement and editor closure | — no direct editor-return assertion |
| `21a3fb0` | Preserve commas within a single tag | Chrome · edit and filter by `Background, context` |
| `28eadb0` | Give the toolbar popup a stable intrinsic width | Chrome · assert `body.clientWidth` is 420 |
| `1b8a014` | Accept a leading byte-order mark in JSON | reading · `reads a UTF-8 backup containing a BOM and preserves workflow fields` |
| `6f2b605` | Avoid replacing a malformed stored collection | reading · `corrupt local storage stays intact if a save is attempted` |
| `177aaa9` | Validate live storage events before rendering | — the worker test above does not dispatch a malformed event |
| `4171225` | Preserve fields omitted by a partial update | reading · `a preview performs no writes and a partial edit retains all untouched fields` |
| `abc4363` | Refresh a live preview after a storage update | — no assertion for changed text while the dialog stays open |
| `f3e4588` | Freeze the pending bulk operation's controls | — no delayed-write assertion |
| `f3e4588` | Restore focus when all bulk targets vanish | — no focus assertion for that transition |

## Later corrections

| Date | Fix | Corrected behavior | Automated evidence |
| --- | --- | --- | --- |
| 2026-12-29 | `0ffc067` | Keep a clipped title stable on a second normalization | sources · `a title truncated at a word boundary stays stable when normalized again` |
| 2026-12-30 | `223c72a` | Close a selection preview if the last selected URL disappears instead of exporting an unrelated row | Chrome · `checkSelection` removes all selected rows from storage and checks the closed dialog and remaining row |
| 2026-12-30 | [0.6.0 review](../extension/popup.mjs) | Keep the active tag filter when an edit removes its last match in Selected only | Chrome · `checkPausedTag` checks the restored option, zero matches, hidden selection and explicit reset |

New capabilities such as CSV export and range selection are outside the
count. The queue extraction in `6fdd037` retained the earlier recovery
behavior. The no-op optimization in `b5bc303` reduced writes. The toolbar
test timing adjustment in `420bd47` and the uploader restriction in
`8a50cba` (PR #5) changed test infrastructure. None receives product
regression credit. Even counting those last two adjustments as uncovered
would give 11 of 19 (57.9%).

## Refresh the review

1. From the repository root, review `git log --date=short --format="%h %cs %s"`
   and the diffs for the latest six calendar months. Check merged PR feedback
   for fixes hidden inside larger changes.
2. Record each corrected behavior, date and commit. Link the assertion that
   would catch a recurrence, or mark the gap. Check both normal and failed
   storage updates when a change affects the popup.
3. Run `npm test` and the [packaged Chrome test](quality-checks.md). Retire
   rows outside the window, verify the named tests still exist, and recompute
   the fraction. Record an empty denominator explicitly if there were no fixes.

# Select sources across searches

The selection belongs to the open popup. It follows URLs across changes to
search, tags, reading status and sort order. Closing the popup clears the
selection and leaves the saved collection intact.

## Build a reading list

1. Filter by a tag or a search term and choose **Select results**. Only
   matching rows are added. Switch to a different filter and repeat.
2. Check the count. For example, **5 selected · 3 hidden by filters** means
   two of the selected rows are currently visible. All five will be exported.
3. Choose **Deselect results** to drop the visible rows while keeping the
   three hidden selections. This leaves all saved sources in the collection.
4. Toggle **Selected only** to review the whole selection. Search, tag and
   status filters pause. You can still sort the selection. Uncheck a row to
   drop it. Toggle **Selected only** again to return to the previous filters.
   Removing the last check returns automatically. If you edit away the last
   matching tag during review, the restored filter shows no matches.
   Choose **Clear filters** to see the full collection again.

**Clear selection** unchecks every row, including hidden ones. **Clear
filters** keeps the selection and resets the search, tag and status controls.

## Check the scope before applying a change

**Edit selected** shows the number of selected sources and any hidden by
filters. Expand **Review selected sources** to compare titles and full URLs.
The apply button includes the target count. Cancel to leave the sources
unchanged. If a target disappears while the dialog is open, the worker reports
it as unavailable.

**Preview** shows the export count and the text in the current sort order.
With no selection, copying or downloading exports the visible results. With
a selection, copying or downloading exports every selected source, even if
the current search finds none. If every selected source disappears while
previewing, the preview closes. **Download JSON** under **Back up or
restore** always saves the entire collection.

## Keyboard and pointer controls

| Action | How |
| --- | --- |
| Toggle one source | Focus its checkbox and press Space, or click the checkbox. |
| Select a range | Check one row, then Shift+click an unchecked box or focus it and press Shift+Space. The range follows the displayed order in either direction. |
| Deselect a range | End the same gesture on a checked row. A change to filters or sort order resets the starting point. |
| Add all visible rows | With focus inside the source list, press Ctrl+A or ⌘A. Inside a text field the shortcut still selects text. |
| Resume search | Press `/` while focused on the list or a toolbar button. This exits **Selected only** and restores the current search. |

The [module tests](../tests/selection.test.mjs) cover range direction,
filtered selections and export order. The [Chrome test](../tests/chrome-smoke.mjs)
also checks keyboard focus, review mode and the bulk and export dialogs.
See [quality checks](quality-checks.md) to run them.

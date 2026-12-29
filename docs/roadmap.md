# Source Clipper roadmap

## January through December 2027

This twelve-month plan guides prioritization from December 2026. It may change in response to feedback and carries no delivery dates.

- **First six months.** Test selection review on long lists and keyboard-only workflows. Prioritize clearer import diagnostics for duplicate links and invalid backups.
- **Following six months.** Evaluate citation previews and compatibility with older backups. Preserve a tested path to move collections between profiles.
- **Throughout the year.** Keep the core collection local and review Chrome platform changes. We do not plan to add account sync, persistent access to all websites, automatic history collection or a hosted reading service.

## Review the 0.6.0 workflow

Today **Select results** adds visible sources to a selection. Changing filters
can hide some of those sources. The selection continues to control **Edit
selected** and export. In a long collection it is easy to forget which
records are still included.

The [selection workflow](selection.md) shows the hidden count and lets
readers review the chosen URLs together. A reader should
be able to remove a mistaken choice without rebuilding the whole selection
or changing any saved record.

### Acceptance example

1. Select three sources and narrow the filter until only one is visible.
2. Check that the popup explains that three are selected and two are hidden.
3. Review the selection, remove one hidden source and return to the filtered
   list. Confirm the filter is intact.
4. Preview an export and open the bulk editor. Both should target the same
   two remaining sources. Clearing the selection should restore exports of
   the filtered results.

Test the empty collection, a deleted selection member, keyboard focus and
the 500-source limit. Cover the selection logic in Node and the interaction
in the packaged Chrome popup. Keep the permission set and JSON backup
format unchanged for this work.

## Later questions

- Would a summary of skipped duplicates help readers review a large import?
- Can the preview make it easier to spot differences between citation
  exports and a full JSON backup?

The local collection remains the focus. Account sync and automatic browsing
history capture fall outside this proposal. Share a small example with
invented URLs in [Issues](https://github.com/FrankOnXY/source-clipper/issues).
Use [release notes](../CHANGELOG.md) to check what has shipped.

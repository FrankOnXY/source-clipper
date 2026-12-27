# Source Clipper 0.4 iteration record

| Round | Change | Commit |
| --- | --- | --- |
| 1 | Read UTF-8 backups with an optional byte-order mark | [1b8a014](https://github.com/FrankOnXY/source-clipper/commit/1b8a014) |
| 2 | Protect a malformed stored collection from being silently overwritten | [6f2b605](https://github.com/FrankOnXY/source-clipper/commit/6f2b605) |
| 3 | Validate storage change events using the same rules as initial load | [177aaa9](https://github.com/FrankOnXY/source-clipper/commit/177aaa9) |
| 4 | Preserve unrelated fields during a partial source update | [4171225](https://github.com/FrankOnXY/source-clipper/commit/4171225) |
| 5 | Keep the reading stage of a source through edits, undo and backup | [c5fb934](https://github.com/FrankOnXY/source-clipper/commit/c5fb934) |
| 6 | Filter the collection by reading stage alongside text and tag filters | [42c485c](https://github.com/FrankOnXY/source-clipper/commit/42c485c) |
| 7 | Persist optional pinned sources without changing legacy records | [40dd855](https://github.com/FrankOnXY/source-clipper/commit/40dd855) |
| 8 | Offer a stable pinned-first collection order | [4f4e925](https://github.com/FrankOnXY/source-clipper/commit/4f4e925) |
| 9 | Avoid storage writes when a submitted edit changes no fields | [b5bc303](https://github.com/FrankOnXY/source-clipper/commit/b5bc303) |
| 10 | Add a tab-separated reading queue export for spreadsheets | [fb57308](https://github.com/FrankOnXY/source-clipper/commit/fb57308) |
| 11 | Let readers set a source status when editing it | [c783b6f](https://github.com/FrankOnXY/source-clipper/commit/c783b6f) |
| 12 | Pin high-priority sources in the editor | [f78dfe1](https://github.com/FrankOnXY/source-clipper/commit/f78dfe1) |
| 13 | Expose the pinned-first sort order in the popup | [1134954](https://github.com/FrankOnXY/source-clipper/commit/1134954) |
| 14 | Filter the popup to saved, reading or completed sources | [c35682f](https://github.com/FrankOnXY/source-clipper/commit/c35682f) |
| 15 | Make pin and reading status visible beside each saved source | [c0712b2](https://github.com/FrankOnXY/source-clipper/commit/c0712b2) |
| 16 | Make reading queue spreadsheet output available in export preview | [8f4fdf7](https://github.com/FrankOnXY/source-clipper/commit/8f4fdf7) |
| 17 | Reset active filters in one step while keeping the selected rows | [5e0ebb2](https://github.com/FrankOnXY/source-clipper/commit/5e0ebb2) |
| 18 | Clear the search field with Escape without dismissing a dialog | [052c8bf](https://github.com/FrankOnXY/source-clipper/commit/052c8bf) |
| 19 | Skip rebuilding tag options while typing or selecting rows | [d410478](https://github.com/FrankOnXY/source-clipper/commit/d410478) |
| 20 | Reuse the computed search results when updating export controls | [d65a522](https://github.com/FrankOnXY/source-clipper/commit/d65a522) |
| 21 | Read pasted link lists with line-specific validation errors | [cd30558](https://github.com/FrankOnXY/source-clipper/commit/cd30558) |
| 22 | Preserve titles when pasting Source Clipper Markdown citations | [68eb378](https://github.com/FrankOnXY/source-clipper/commit/68eb378) |
| 23 | Apply one URL merge rule to backups and pasted collections | [7dcbcb4](https://github.com/FrankOnXY/source-clipper/commit/7dcbcb4) |
| 24 | Estimate additions, duplicate counts and capacity before importing links | [104b642](https://github.com/FrankOnXY/source-clipper/commit/104b642) |
| 25 | Commit pasted links and citations in one serialized storage write | [c27d043](https://github.com/FrankOnXY/source-clipper/commit/c27d043) |
| 26 | Preview pasted URLs and citations before modifying the collection | [78919ed](https://github.com/FrankOnXY/source-clipper/commit/78919ed) |
| 27 | Apply a reviewed paste batch explicitly and invalidate stale previews | [531a3f4](https://github.com/FrankOnXY/source-clipper/commit/531a3f4) |
| 28 | Reuse local Blob downloads for backup and export actions | [cac2737](https://github.com/FrankOnXY/source-clipper/commit/cac2737) |
| 29 | Save Markdown, URL, CSV and TSV export previews as local files | [3741a19](https://github.com/FrankOnXY/source-clipper/commit/3741a19) |
| 30 | Keep a live export preview aligned with collection updates | [abc4363](https://github.com/FrankOnXY/source-clipper/commit/abc4363) |
| 31 | Verify exported backups retain reading status and pinning | [e3959dd](https://github.com/FrankOnXY/source-clipper/commit/e3959dd) |
| 32 | Cover backward-compatible reading status and combined filters | [529063f](https://github.com/FrankOnXY/source-clipper/commit/529063f) |
| 33 | Check pin sorting stability and nonmutation of the saved order | [d04612c](https://github.com/FrankOnXY/source-clipper/commit/d04612c) |
| 34 | Exercise paste import of real Markdown export and numbered errors | [2462856](https://github.com/FrankOnXY/source-clipper/commit/2462856) |
| 35 | Verify paste preview and import share identical duplicate rules | [f7536cb](https://github.com/FrankOnXY/source-clipper/commit/f7536cb) |
| 36 | Lock down non-destructive handling of malformed storage | [1ff0407](https://github.com/FrankOnXY/source-clipper/commit/1ff0407) |
| 37 | Check preview purity, no-op edits and partial update preservation | [ccc64b8](https://github.com/FrankOnXY/source-clipper/commit/ccc64b8) |
| 38 | Verify tab-separated output can be pasted without creating extra rows | [5eb8498](https://github.com/FrankOnXY/source-clipper/commit/5eb8498) |
| 39 | Verify reading status, pinning and filter reset through the real toolbar | [523dc37](https://github.com/FrankOnXY/source-clipper/commit/523dc37) |
| 40 | Confirm Chrome checks pasted citations before writing the collection | [dcd19cf](https://github.com/FrankOnXY/source-clipper/commit/dcd19cf) |
| 41 | Store a validated collection sort preference in the browser profile | [af29979](https://github.com/FrankOnXY/source-clipper/commit/af29979) |
| 42 | Restore the most recent sort when reopening the popup | [35063fa](https://github.com/FrankOnXY/source-clipper/commit/35063fa) |
| 43 | Verify sort persistence preserves the stored research collection | [ed09ccd](https://github.com/FrankOnXY/source-clipper/commit/ed09ccd) |
| 44 | Exercise persisted sort in Chrome and capture the real reading workflow | [6340e4e](https://github.com/FrankOnXY/source-clipper/commit/6340e4e) |
| 45 | Update both project sites with the verified reading and import workflows | [c90c503](https://github.com/FrankOnXY/source-clipper/commit/c90c503) |
| 46 | Document reading status, paste preview, download scope and TSV | [b83bde5](https://github.com/FrankOnXY/source-clipper/commit/b83bde5) |
| 47 | Provide Chinese instructions for the expanded citation workflow | [2d1c51d](https://github.com/FrankOnXY/source-clipper/commit/2d1c51d) |
| 48 | Test the documented Node 22 support alongside packaging on Node 24 | [705e276](https://github.com/FrankOnXY/source-clipper/commit/705e276) |
| 49 | Show the actual pinned reading queue in release documentation | [ffe52f3](https://github.com/FrankOnXY/source-clipper/commit/ffe52f3) |
| 50 | Record the completed iteration history for release or review | |

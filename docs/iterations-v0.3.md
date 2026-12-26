# Source Clipper 0.3.0 iteration record

This cycle added research metadata, explicit export scope, recoverable removal, and portable backups to the existing Chrome extension.

| Round | Change | Commit |
| --- | --- | --- |
| 1 | Define acceptance criteria for a research collection workflow | [c333add](https://github.com/FrankOnXY/source-clipper/commit/c333add) |
| 2 | Set explicit bounds for captured URLs and saved collections | [d0d1c53](https://github.com/FrankOnXY/source-clipper/commit/d0d1c53) |
| 3 | Trim titles without splitting Unicode code points | [d25520d](https://github.com/FrankOnXY/source-clipper/commit/d25520d) |
| 4 | Preserve literal citation titles in Markdown exports | [44aea2a](https://github.com/FrankOnXY/source-clipper/commit/44aea2a) |
| 5 | Define bounded case-insensitive source tags | [9d5c0c0](https://github.com/FrankOnXY/source-clipper/commit/9d5c0c0) |
| 6 | Preserve multiline research notes with a clear size limit | [9830c37](https://github.com/FrankOnXY/source-clipper/commit/9830c37) |
| 7 | Represent the capture time without inventing dates for legacy sources | [8239e37](https://github.com/FrankOnXY/source-clipper/commit/8239e37) |
| 8 | Search titles, URLs, notes and normalized tag names | [58deb75](https://github.com/FrankOnXY/source-clipper/commit/58deb75) |
| 9 | Offer stable title, domain and collection orderings | [b030d21](https://github.com/FrankOnXY/source-clipper/commit/b030d21) |
| 10 | Export spreadsheet-safe CSV with titles, tags and notes | [fae939f](https://github.com/FrankOnXY/source-clipper/commit/fae939f) |
| 11 | Create a versioned, bounded JSON backup format | [981a0e5](https://github.com/FrankOnXY/source-clipper/commit/981a0e5) |
| 12 | Read 0.2 saved sources without rewriting the browser profile | [d82e4df](https://github.com/FrankOnXY/source-clipper/commit/d82e4df) |
| 13 | Timestamp new captures and leave duplicate records intact | [4f9d0ba](https://github.com/FrankOnXY/source-clipper/commit/4f9d0ba) |
| 14 | Update research metadata without changing the source URL or capture time | [ad94f53](https://github.com/FrankOnXY/source-clipper/commit/ad94f53) |
| 15 | Restore a removed source with its original metadata and position | [55f69bd](https://github.com/FrankOnXY/source-clipper/commit/55f69bd) |
| 16 | Merge JSON backups in a single write without replacing existing records | [e36bf4c](https://github.com/FrankOnXY/source-clipper/commit/e36bf4c) |
| 17 | Keep all popup mutations serialized after individual request failures | [6fdd037](https://github.com/FrankOnXY/source-clipper/commit/6fdd037) |
| 18 | Test export escaping, long URLs and Unicode boundaries | [97bfa7c](https://github.com/FrankOnXY/source-clipper/commit/97bfa7c) |
| 19 | Cover search, legacy records and lossless backup round trips | [0996e66](https://github.com/FrankOnXY/source-clipper/commit/0996e66) |
| 20 | Test serialized mutations, stable undo and all-or-nothing import | [4b3a91a](https://github.com/FrankOnXY/source-clipper/commit/4b3a91a) |
| 21 | Make popup search cover every research field | [0e04b90](https://github.com/FrankOnXY/source-clipper/commit/0e04b90) |
| 22 | Filter saved collections by an existing tag | [882f51c](https://github.com/FrankOnXY/source-clipper/commit/882f51c) |
| 23 | Add visible sort controls without changing the saved collection | [bfeb065](https://github.com/FrankOnXY/source-clipper/commit/bfeb065) |
| 24 | Announce the result count and disable save until the tab is validated | [48de49c](https://github.com/FrankOnXY/source-clipper/commit/48de49c) |
| 25 | Show the destination domain beneath each saved title | [c5a3287](https://github.com/FrankOnXY/source-clipper/commit/c5a3287) |
| 26 | Edit source titles, tags and notes in a keyboard-accessible dialog | [d5ce706](https://github.com/FrankOnXY/source-clipper/commit/d5ce706) |
| 27 | Display research context while keeping source rows compact | [0b85260](https://github.com/FrankOnXY/source-clipper/commit/0b85260) |
| 28 | Show the actual capture date in the browser locale | [9a9eff0](https://github.com/FrankOnXY/source-clipper/commit/9a9eff0) |
| 29 | Offer immediate undo for the most recent removal | [fa73f07](https://github.com/FrankOnXY/source-clipper/commit/fa73f07) |
| 30 | Keep keyboard focus stable as rows change or the editor closes | [bedbd82](https://github.com/FrankOnXY/source-clipper/commit/bedbd82) |
| 31 | Select individual citations without changing stored sources | [85d1e70](https://github.com/FrankOnXY/source-clipper/commit/85d1e70) |
| 32 | Select the visible results and expose the total selection count | [8d9c35f](https://github.com/FrankOnXY/source-clipper/commit/8d9c35f) |
| 33 | Apply a consistent selection rule to every export | [5a9753a](https://github.com/FrankOnXY/source-clipper/commit/5a9753a) |
| 34 | Expose CSV alongside Markdown and plain URL export | [274d82f](https://github.com/FrankOnXY/source-clipper/commit/274d82f) |
| 35 | Preview the exact text for all three export formats | [b3ee356](https://github.com/FrankOnXY/source-clipper/commit/b3ee356) |
| 36 | Provide selectable export text when clipboard access fails | [02f79f2](https://github.com/FrankOnXY/source-clipper/commit/02f79f2) |
| 37 | Download a full local JSON backup without new browser permissions | [cbf6cac](https://github.com/FrankOnXY/source-clipper/commit/cbf6cac) |
| 38 | Merge backups from a local JSON file and report duplicate counts | [201a49c](https://github.com/FrankOnXY/source-clipper/commit/201a49c) |
| 39 | Style collection controls, dialogs and results for compact Chrome popups | [ca4b12b](https://github.com/FrankOnXY/source-clipper/commit/ca4b12b) |
| 40 | Keyboard-focus search and defer saving until the popup is ready | [9d0d1c2](https://github.com/FrankOnXY/source-clipper/commit/9d0d1c2) |
| 41 | Preserve commas inside tags when editing imported collections | [21a3fb0](https://github.com/FrankOnXY/source-clipper/commit/21a3fb0) |
| 42 | Exercise editing, tag filters, selected exports and undo in real Chrome | [ff50289](https://github.com/FrankOnXY/source-clipper/commit/ff50289) |
| 43 | Import, deduplicate and download a real JSON backup in Chrome | [86b151f](https://github.com/FrankOnXY/source-clipper/commit/86b151f) |
| 44 | Lock down export scope when a selected source is filtered out | [6676d8f](https://github.com/FrankOnXY/source-clipper/commit/6676d8f) |
| 45 | Validate manifest-referenced files and exclude scratch files from install ZIPs | [33e7e8a](https://github.com/FrankOnXY/source-clipper/commit/33e7e8a) |
| 46 | Check browser modules and publish checksums for the tested Chrome ZIP | [1ddc985](https://github.com/FrankOnXY/source-clipper/commit/1ddc985) |
| 47 | Create bilingual install and research guides with real product imagery | [1911d3d](https://github.com/FrankOnXY/source-clipper/commit/1911d3d) |
| 48 | Check both language pages and deploy the project site with GitHub Pages | [134573e](https://github.com/FrankOnXY/source-clipper/commit/134573e) |
| 49 | Verify intrinsic Chrome popup sizing and update the product screenshot | [28eadb0](https://github.com/FrankOnXY/source-clipper/commit/28eadb0) |
| 50 | Version the extension and document the release workflow | [v0.3.0](https://github.com/FrankOnXY/source-clipper/tree/v0.3.0) |

[Acceptance criteria](quality.md) · [Physical install ZIP](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.3.0)

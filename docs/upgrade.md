# Update, restore or remove Source Clipper

For 0.6.0 and later, [verify the signed release artifacts](signatures.md) before installation. The worked example below covers an earlier version that predates signing.

These steps cover the unpacked Chrome extension. The example uses
[0.5.0](https://github.com/FrankOnXY/source-clipper/releases/tag/v0.5.0).

## Keep a recoverable copy

1. Open the popup in the profile containing your sources. Clear filters and
   note the collection size and a few recognizable entries.
2. In 0.3.0 or later, choose **Back up or restore → Download JSON**. Confirm
   the download finished. It contains the full collection, including notes
   and tags. Keep it private and outside the extension installation folder.
3. In 0.1.0 or 0.2.0, clear the filter and copy the URLs and Markdown to a
   private local document as a reading copy. These versions predate JSON
   backup. [Update in place](#update-in-place) first. After reloading, check
   the collection and **Download JSON** before moving the folder or removing
   the extension.
4. Keep a copy of the previous install ZIP. Extension files alone cannot
   restore the profile’s collection.

**Long URLs from 0.2.0.** A legacy URL may exceed 8,192 characters.
**Paste links** in 0.4.0 or later rejects a URL over that limit, including
one inside a Markdown citation. The limit applies before and after URL
normalization. An in-place update retains these records. To transfer them,
use **Back up or restore → Merge JSON backup** with the JSON file saved
after the update. Verify that the long links open in the destination profile
before removing the original.

## Update in place

Download the install ZIP and `SHA256SUMS` from the same release. In a folder
containing both, use `shasum -a 256 -c SHA256SUMS` on macOS or
`sha256sum --check SHA256SUMS` on Linux. Stop on a mismatch.

Extract into a staging folder and find `manifest.json`. Close the popup.
Replace the packaged files in the original extension directory, keeping the
same directory path. Open `chrome://extensions` in the original profile,
choose **Reload** on Source Clipper and check the displayed version. Check
the collection size, a saved note and a sample export before discarding the
old install files. For a checkout used with **Load unpacked**, keep the loaded
path pointing to the checkout’s `extension/` directory.

## Restore and troubleshoot

| Symptom | Action |
| --- | --- |
| Empty list after an update | Check the Chrome profile and loaded directory first. Avoid removing the old extension. If necessary, use **Back up or restore → Merge JSON backup** and compare the added and skipped counts. |
| A restored record still has a newer note | Merge keeps the current record for an existing normalized URL. Restore into a separate empty profile to inspect the older copy before making individual edits. |
| Import rejected | Use a Source Clipper version 1 JSON backup of at most 16 MiB. The merged collection can hold 500 sources. Keep the original file intact and check any reported record number on a copy. |
| A source was just removed | Use **Undo removal** before closing the popup. After it closes, recover the entry from a backup or save the page again. |

Restore the preferred sort separately. JSON restores source records only.
To test a rollback, load the older ZIP in a disposable profile first. Older
versions may omit fields added later. Keep the newer backup untouched.

## Remove

Check a restoration in another profile before removing the original. In
`chrome://extensions`, choose **Remove** for Source Clipper. Treat the local
collection as lost after removal. Downloaded exports and backups remain on
disk and require separate cleanup if you no longer need them.

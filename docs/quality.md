# Source Clipper acceptance criteria

- Capture starts from the toolbar and works with the existing activeTab and storage permissions.
- Existing saved links remain readable after an update. Editing a title, adding context, and restoring a removed item preserve the normalized URL.
- Search, sorting, tag filtering and selection have consistent results across Markdown, plain URLs and CSV. Exports identify the current result scope.
- A versioned JSON backup preserves the full list. Import validates the entire file before writing and preserves existing URLs when merging.
- Release tests load the ZIP in desktop Chrome and exercise the toolbar interaction, editing, selection, clipboard, backup, and deletion recovery.
- The README explains installation, data handling, compatibility, and how to recover a backup.

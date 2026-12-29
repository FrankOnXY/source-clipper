# Security design for Source Clipper

A saved page can supply an untrusted title or URL. A backup may have been edited outside the extension. Treat both as data, including when a record comes back from local storage.

## Browser and storage boundaries

- **Use temporary access.** The [manifest](../extension/manifest.json) requests only `activeTab` and `storage`. Keep capture tied to a user action. Do not request persistent access to every site for a toolbar operation.
- **Check each write.** The [worker](../extension/worker.mjs) handles a limited set of operations. Validate a whole selection before persisting it. Check both the operation and the affected records, even if the popup already checked them. A new import must not silently replace an existing record.
- **Reject unsupported inputs.** [Source normalization](../extension/sources.mjs) allows HTTP and HTTPS URLs without embedded credentials. Enforce field and collection limits. When rendering, build DOM nodes and assign titles with `textContent` so page text cannot supply popup markup. Keep executable code in the packaged extension.
- **Make export predictable.** Escape Markdown syntax and preserve spreadsheet fields as literals. Test both the export and what a user gets after re-importing. Show the scope of a bulk change before writing it, including selections outside the current filter.
- **Minimize shared state.** The collection belongs to the local browser profile. A downloaded backup is a separate, readable file, and may contain personal notes and private query strings. Review it before sharing. Test in an isolated profile with synthetic data.

## Distribution and trust

Starting with 0.6.0, [verify each signature](signatures.md) against the expected repository, workflow, tag and commit before installing a release. The automated source snapshots on the release page are outside the set of signed project assets.

The extension provides no account service, password store, encryption, key exchange or cryptographic random number generation. It stores links, including plain HTTP links, without using their destinations as a software update source. Browser navigation is handled by Chrome.

Use the HTTPS [release page](https://github.com/FrankOnXY/source-clipper/releases) for the ZIP and SHA256SUMS. The [build workflow](../.github/workflows/ci.yml) uses the standard `sha256sum` utility. The public checksum detects file changes but cannot by itself verify publisher identity. Never trust a digest fetched over plain HTTP. Verify the expected tag and review the corresponding source. Publication requires a matching version tag and successful checks. The release job has separate write permissions.

Never commit credentials, exported collections or personal browser profiles. Follow the [security policy](../SECURITY.md) for private reports.

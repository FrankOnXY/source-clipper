# Source Clipper maintenance and handoff

This runbook covers the unpacked extension and its download site. It can be
used by an authorized successor to reproduce a release or resume a pending
change. It makes no assumption about staffing or access.

## Establish the starting point

- Record the [published tag](https://github.com/FrankOnXY/source-clipper/releases),
  full commit, matching version in `extension/manifest.json` and last successful
  [CI run](https://github.com/FrankOnXY/source-clipper/actions/workflows/ci.yml).
  The 0.5.0 baseline is `v0.5.0`. Check whether `main` has moved since then.
- Read [release notes](../CHANGELOG.md), [design](architecture.md) and open
  issues. Reproduce reports in a disposable Chrome profile with synthetic
  records. Keep sensitive reports in the [private channel](../SECURITY.md).
- Confirm who can review, merge, publish releases and manage Pages. If a
  permission is missing, ask the repository owner to grant only the relevant
  role. Never transfer a personal login, exported profile or access token.

## From a change to a release

1. Follow [contribution instructions](../CONTRIBUTING.md) on a branch. For
   changes to saved fields, test old records, JSON round trips and the
   behavior of a failed import. For popup changes, test keyboard access and
   selections spanning filters.
2. Run the [quality checks](quality-checks.md) on the current branch. Inspect
   the ZIP contents, load the extracted package and test capture, export and
   restore. For an older tag, use its own scripts and lockfile.
3. Prepare the manifest version, release notes and both language guides in
   the release PR. Verify the website build and the merged commit’s checks.
   An authorized publisher can then tag that commit with `v` plus the exact
   manifest version. A version tag triggers the publishing workflow.
4. Review the tag run. The build compares two ZIPs, exercises the extracted
   extension in Chrome and generates `SHA256SUMS`. The release job checks
   the digest before publishing. Download the public assets and follow the
   [update instructions](upgrade.md). Check the [site](https://frankonxy.github.io/source-clipper/)
   points to the intended version.

## If a release stalls

Check the failing job, tag, manifest and any existing release before retrying.
For a transient runner failure, rerun the failed job on the same revision.
For a bad package, document the impact and prepare a corrected version with
a fresh tag. Preserve the old tag and evidence. If the website alone is
stale, inspect the [Pages workflow](../.github/workflows/pages.yml) separately.

## Leave a handoff

Record the last verified tag and commit, workflow links, open PRs, current
backup compatibility, outstanding decisions and the next reproducible
command. Keep a local clone with tags and a copy of the public ZIP and
checksums. Confirm the successor can build and test the ZIP using their own
account before transferring release duties. If nobody can publish, document
the pause and point users to the last verified download.

For current releases, include the source archive alongside the install ZIP and SHA256SUMS. [Check every signature](signatures.md) before testing an install.

## Dependency review

The [dependency review workflow](../.github/workflows/dependencies.yml) runs on pull requests, main updates and a weekly schedule. Run `npm audit --include=dev` against the locked tooling tree. The extension packages its own browser modules. Review lockfile changes, reinstall with `npm ci --ignore-scripts` and run both Chrome tests on an isolated profile. Read the workflow log on failure. Distinguish registry errors from an advisory. Check whether affected code is distributed, runs at build time or handles project inputs. Upgrade affected components and rerun the checks. If a report is inapplicable, retain the component, version, reasoning and review date with the issue or private advisory. Revisit that decision on a dependency change. Handle confidential findings through [SECURITY.md](../SECURITY.md).

## Handoff exercise

The [current roles](../GOVERNANCE.md) identify who can act. Before relying on a deputy, verify consent, repository access and a way to report an absence. Use separate accounts with no shared secrets. In a rehearsal the deputy should demonstrate issue creation and closure, review and merge a harmless change, produce the release artifacts, verify a signature and check access to the publication workflow. Record the date, scope and any remaining restrictions. Keep credentials out of this record. A runbook alone does not establish a successor.

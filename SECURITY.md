# Source Clipper security policy

## Report privately

Use [Report a vulnerability](https://github.com/FrankOnXY/source-clipper/security/advisories/new) while signed in to GitHub. The report goes privately to repository maintainers. Keep the discussion in the private advisory until disclosure is coordinated. Do not post security details in a public issue or pull request.

Include the affected version or commit, operating system, expected behavior, observed impact and enough detail to reproduce the behavior safely. For this project, include the Chrome version, affected extension workflow and a synthetic example using public URLs where possible. Remove secrets, personal data and unrelated files before sending a report.

## Response and updates

We aim to acknowledge private reports within 14 days. Maintainers review the impact and affected versions, prioritize critical issues immediately and coordinate a fix and disclosure with the reporter. We track confirmed findings from automated analysis through the same process. For medium or higher severity issues, the goal is to release a fix before public disclosure where feasible and within 60 days of public disclosure at the latest.

Use the [latest release](https://github.com/FrankOnXY/source-clipper/releases/latest) for fixes. When a fix becomes public, check [security advisories](https://github.com/FrankOnXY/source-clipper/security/advisories) and the [release notes](CHANGELOG.md) for affected versions, mitigations and upgrade instructions.

The [assurance case](docs/assurance.md) links security requirements to tests and limitations. See [security design](docs/security-design.md) for the local data model and release checks. For ordinary bugs, use [GitHub Issues](https://github.com/FrankOnXY/source-clipper/issues).

## Publication and follow-up

Credit reporters of resolved vulnerabilities in the public advisory or release notes unless they request anonymity. Confirm the preferred attribution before publication. Track dependency updates through the [maintenance process](docs/maintenance.md) and [verify signatures](docs/signatures.md) before using a release.

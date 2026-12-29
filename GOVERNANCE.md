# How Source Clipper is maintained

## Roles and decisions

[FrankIndie](https://github.com/FrankIndie) is the current maintainer, repository administrator and release manager. These roles are held by one person. The maintainer decides what to merge, coordinates private vulnerability reports, handles conduct concerns and makes final scope and compatibility decisions. The administrator manages access, workflows and the project site. The release manager reviews checks, selects the exact revision, publishes the version and verifies downloads.

Anyone may propose a change in [Issues](https://github.com/FrankOnXY/source-clipper/issues) or submit a pull request under the [contribution guide](CONTRIBUTING.md). Contributors describe the use case, confirm rights to their work, provide tests and respond to feedback. Reviewers check correctness, compatibility, security and the evidence for the change. Automated checks assist review. Bots and tools have no decision-making role.

For a significant change, start with a public proposal. Explain alternatives and identify affected users. The maintainer seeks agreement and records the decision and rationale on the issue or pull request. If disagreement remains, the maintainer makes the final decision. Reopen the discussion with new evidence or a reproducible example. Follow the [code of conduct](CODE_OF_CONDUCT.md). Use the [private reporting process](SECURITY.md) for software vulnerabilities.

## Delegation and handoff

Contributors can express interest in maintenance through an issue with examples of their work. The maintainer reviews prior contributions, obtains consent, assigns the minimum necessary role and records the appointment here. Access is individual and can be removed when responsibilities change. Propose governance changes by pull request following the same decision process.

The [maintenance guide](docs/maintenance.md) describes release recovery and transfer. There is currently no designated deputy. The public repository permits independent forks, but continued operation of this repository within a week of an unexpected absence is not guaranteed.

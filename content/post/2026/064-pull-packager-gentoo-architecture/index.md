---
title: "From Per-Package Updaters to a Pull-Based Gentoo Overlay"
date: 2026-12-13T10:28:00+11:00
draft: false
tags: ["gentoo", "packaging", "ci-cd", "goreleaser", "pull-packager"]
categories: ["Software Development", "Linux"]
author: "Arran Ubels"
---

<!-- cspell:words distfiles ebuild ebuilds eclass eclasses mvcommon pkgcheck rntocase SRC_URI updaters -->

A package repository should not need a different release pipeline for every application it distributes. A project knows what it builds, which platforms it supports and how the resulting files should be installed. The repository knows its own package policies, existing versions and verification requirements. These responsibilities can be separated without giving a producer permission to write into every repository that distributes its software.

This is the motivation behind [Pull Packager](https://github.com/arran4/pull-packager), which is now being used to migrate packages in [my Gentoo overlay](https://github.com/arran4/arrans_overlay). The change is incremental: existing packages keep their update mechanism until their replacement has been verified.

## From individual updaters to producer and receiver

The earlier overlay architecture maintained application-specific update workflows. Each workflow had to discover releases, understand archive naming and installation conventions, generate or update an ebuild, and arrange for the resulting changes to be reviewed. Some of that work belonged to the application, and some belonged to the overlay.

The new architecture moves the package recipe closer to the release that it describes. A producer publishes its ordinary binary archives and an indexed set of package definitions alongside them. A receiver lists the producers it trusts, pulls the definitions for its own ecosystem and reconciles them with its repository.

| Responsibility | Producer | Receiver |
| --- | --- | --- |
| Build and release binaries | Yes | No |
| Describe supported platforms and installation | Yes | Validate |
| Select package identity | Propose | Authorise ownership |
| Maintain existing ebuild versions and Manifest | Supply recipe | Reconcile |
| Run native package verification | Optional producer checks | Yes |
| Open package repository updates | No direct access required | Yes |

For Gentoo, the generated artifact is an ebuild, not an installed package or a replacement for Portage. Other receivers can consume definitions for Homebrew, Scoop, Arch, Nix, WinGet and Chocolatey from the same release. An application only publishes definitions for targets it actually supports.

## How a Gentoo update works

A receiver configured for the overlay follows this sequence:

1. Retrieve the indexed recipe from a trusted producer's release. Confirm that the producer owns the package directory it is proposing to update.
2. Stage the package against a specific overlay commit, preserving existing ebuilds and relevant Manifest records. Download and verify the actual distfiles.
3. Select the ebuild revision. A new upstream version starts without a revision suffix; changed packaging for the same version can require a revision. An unchanged candidate should produce no update.
4. Independently verify the staged result using Portage. The verification job has read-only repository permissions and tests the candidate against the same overlay base.
5. Publish the verified candidate as a review pull request from a separate job. If the default branch has advanced since verification, the update must be staged and verified again.

This arrangement does not automatically merge package changes. It automates their preparation, verification and submission, while preserving the overlay's review boundary.

The initial production update [advanced Pull Packager to 0.1.10](https://github.com/arran4/arrans_overlay/pull/1177) through this process. The [mvcommon migration](https://github.com/arran4/arrans_overlay/pull/1174) subsequently replaced its individual updater after verifying the installation and package metadata.

## What changes for Gentoo users?

Existing package atoms are retained during migration wherever possible. Users continue to install and update packages using Portage. They do not need to install Pull Packager merely to use the overlay.

For ordinary applications, executables should install under the normal Gentoo paths, such as `/usr/bin`. Some legacy packages used `/opt/bin`; when an application changes installation location or compatibility commands, an overlay news item explains the user-visible consequences. A packaging change at the same upstream version may appear as an ebuild revision.

Binary and source packages are distinct. The ordinary binary form uses a `-bin` suffix by default. A source build is explicitly configured and uses a suitable application-specific ebuild template; the existence of a Git tag alone is not evidence that a source build can be packaged correctly.

## Where the libraries fit

[Gentoo Overlay Publisher](https://github.com/arran4/gentoo-overlay-publisher) provides reusable Gentoo package planning and rendering functionality. [G2](https://github.com/arran4/g2), which is both a command-line tool and a Go library, provides the overlay-aware ebuild, revision and Manifest operations used by Pull Packager. Pull Packager consumes these libraries as Go dependencies; it does not require a separate G2 executable to perform receiver reconciliation.

The currently released receiver is deliberately conservative. It supports ordinary binary recipes and tested explicit-phase source recipes, but does not yet accept ebuilds that require authoritative evaluation of inherited eclasses. Such ebuilds must be handled separately until the staged source evaluation capability is available. An uncertain source list must not result in a guessed Manifest.

## Why pull instead of push?

A producer's release credentials no longer need write access to each downstream package repository. The receiver controls which producers it trusts, when it checks for changes and which validation applies. The same indexed release can serve multiple receivers without duplicating package repository publishing logic in the producer.

The separation is also useful when migrating existing packages. Keep the legacy updater active until the replacement can reproduce the required installation and preserve package identity. Then switch ownership of that package to the common receiver and remove the old updater. The two mechanisms must not compete for the same package after the cutover.

This is an alternative distribution model for projects that publish release artifacts. It is not a proposal to replace Gentoo's source package ecosystem or the policies of official distribution repositories.

## Further reading

- [Pull Packager source and documentation](https://github.com/arran4/pull-packager)
- [Gentoo receiver documentation](https://arran4.github.io/pull-packager/docs/receiver/)
- [Gentoo overlay](https://github.com/arran4/arrans_overlay)
- [Gentoo Overlay Publisher](https://github.com/arran4/gentoo-overlay-publisher)
- [G2](https://github.com/arran4/g2)

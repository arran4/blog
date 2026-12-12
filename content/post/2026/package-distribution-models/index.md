---
title: "Package distribution models: source, binaries, repositories and registries"
date: 2026-12-13T10:31:00+11:00
draft: false
tags: ["packaging", "distribution", "package-managers", "automation"]
categories: ["software-development"]
---
<!-- cspell:words AppStream buildhost binhost Copr dpkg Flathub GoReleaser Nixpkgs nuspec pacman PKGBUILD Repology rpmbuild Snapcraft WinGet -->

A package manager is not a distribution architecture. Two ecosystems may both install a binary, yet require completely different work from a publisher. A distribution can build from source, offer a binary cache, accept community recipes and allow private repositories at the same time.

This article defines a vocabulary for comparing these routes without conflating the software's upstream project, a package repository, a build service and an index.

## Roles and objects

| Term | Meaning |
| --- | --- |
| Application upstream | The project responsible for the original software and its releases. |
| Packaging recipe | Instructions and metadata for building, installing or acquiring the software. |
| Source package | Sources and packaging metadata sufficient for a distribution build process; not just an upstream source archive. |
| Binary package | Installable output produced from a build or from repackaging an existing binary. |
| Package repository | A collection of package definitions or installable artifacts. |
| Package registry | A service that accepts submissions and maintains package identities, versions and access. |
| Build service | A service that executes builds in target environments and may publish the results. |
| Repository directory | An index of repositories, not necessarily of individual packages. |
| Federated package index | A combined searchable catalogue of packages from independently maintained repositories. |
| Binary cache | A store of previously built outputs, not necessarily an independent package admission authority. |
| Downstream | An ecosystem consuming packages or source from another upstream, potentially with its own modifications. |

## Four classification axes

Use these labels as shorthand, not as a ranking. Some routes have several applicable labels.

### A. Build and payload model

* **S1 — Source-enforced:** software is normally built from source according to the destination's policy, with any exceptions governed by that policy.
* **S2 — Source-oriented:** source builds are conventional but recipes for prebuilt software are supported.
* **B1 — Externally hosted binary:** the recipe refers to binaries hosted outside the destination repository.
* **B2 — Repository-hosted binary:** installable packages are hosted by the repository or a cache associated with it.
* **H — Hybrid:** several approaches are first-class.

Source policy and binary hosting are independent: S1 plus B2 describes a distribution that accepts source packages and publishes compiled binaries. A binary cache can coexist with S2. The fact that a package is installed as a binary does not establish where it was built or whether source submission was required.

### B. Governance

* **G1 — Official:** governed by the primary platform or distribution.
* **G2 — Community:** a shared community collection or federation with its own admission policy.
* **G3 — Hosted personal:** a publisher-controlled namespace on a shared service.
* **G4 — Independent:** a publisher-controlled repository and publication process.

A hosted registry can be official to a platform while the individual packages are maintained by independent publishers. Governance is not a trust rating.

### C. Publication

* **P1 — Pull aggregation:** a receiver retrieves package definitions or artifacts from producer releases.
* **P2 — Git push:** a publisher updates a destination repository directly.
* **P3 — Reviewed submission:** changes are submitted for another project's approval.
* **P4 — Registry upload:** an authenticated publisher uploads a package.
* **P5 — Remote build submission:** a service receives source packages or build definitions and builds them.
* **P6 — Repository publication:** a publisher creates indexes, signs metadata and publishes artifacts.
* **P7 — Downstream import:** one distribution imports or adapts packaging from another.

Registration of a whole repository in a federation or directory is distinct from publishing packages into that repository.

### D. Discovery

* **D1 — Default package index:** available through the ecosystem's usual configured source.
* **D2 — Federated package index:** combines separately maintained repositories.
* **D3 — Repository directory:** points users to repositories.
* **D4 — Curated directory:** selectively lists noteworthy repositories.
* **D5 — Cross-ecosystem index:** aggregates selected repositories from several package managers.
* **D6 — Independent catalogue:** a searchable or browsable site for one publisher.

Discovery is not endorsement. A catalogue entry does not grant permission to execute its recipe, install its contents or trust the publisher's signing key.

## Comparing distribution routes

| Route | Build/payload | Governance | Publication | Discovery |
| --- | --- | --- | --- | --- |
| Gentoo main tree | S2; source and binary packages | G1 | P3 | D1 |
| Independent Gentoo overlay | S2/B1 | G4 | P1/P2 | D3/D6 |
| Nixpkgs | S2/B2; binary cache | G1 | P3 | D1 |
| Nix User Repository (NUR) | S2/B1; caches optional | G2 federation of G4 repositories | Registration; P1/P2 inside each repository | D2 |
| Homebrew Core | S1/B2; bottles | G1 | P3 | D1 |
| Homebrew Cask | B1, usually | G1 | P3 | D1 |
| Independent Homebrew tap | H | G4 | P1/P2 | D4/D6 |
| Scoop official buckets | B1, usually | G1 | P3 | D1 |
| Independent Scoop bucket | B1, usually | G4 | P1/P2 | D2/D6 |
| WinGet default community source | B1 | G1 | P3 | D1 |
| Independent WinGet source | B1 | G4 | Source service publication | D6 |
| Chocolatey Community Repository | B1/B2 | G2 | P4 | D1 |
| Arch official repositories | S1/B2, normally | G1 | Maintainer submission | D1 |
| Arch User Repository (AUR) | S2/B1 | G2 | P2 per package | D1 through AUR tooling |
| Independent pacman repository | B2 | G4 | P6 | D3/D6 |
| Debian archive | S1/B2 | G1 | P3/source upload | D1 |
| Ubuntu archive | S1/B2 | G1 | P3/P7 | D1 |
| Ubuntu PPA | S1/B2, normally | G3 | P5 | Opt-in |
| Independent APT repository | B2 | G4 | P6 | D3/D6 |
| Fedora archive | S1/B2 | G1 | P3/source build | D1 |
| Fedora Copr | H/B2 | G3 | P5 | Opt-in |
| Independent RPM repository | B2 | G4 | P6 | D6 |
| Open Build Service | H/B2 | G3 or G4 | P5 | Opt-in |
| Flathub | S2/B2, source expectations and exceptions | G2 | P3 | D1 for configured Flathub |
| Independent Flatpak remote | H/B2 | G4 | P6 | D6 |
| Snap Store | B2 | G1 platform | P4 | D1 |
| npm registry | Package archives; H | G1 platform | P4 | D1 |
| PyPI | Source distributions and wheels; H | G1 platform | P4 | D1 |
| crates.io | Source archives | G1 platform | P4 | D1 |
| Go modules | Source archives via VCS/proxy | Distributed | VCS publication | Module proxy/index |

The table describes typical routes, not immutable admission requirements. Check the destination's current policy for exceptions.

## Distribution-specific source packages

Debian's common non-native source format uses a `.dsc` control file, upstream `.orig.tar.*` archive and `.debian.tar.*` packaging archive. The packaging directory defines dependencies, build rules, changelog, licensing and patches. A source upload can also require signed `.changes` metadata. A binary `.deb` generated by a release tool is not a substitute for a Debian source package.

RPM packaging uses a spec file, original sources and any patches. A source RPM (`.src.rpm`) bundles build inputs and packaging metadata; the distribution's build tools produce architecture-specific binary RPMs. A binary RPM is not a source RPM.

This creates several independent paths:

* A publisher can use prebuilt binaries to publish a signed independent APT or RPM repository.
* A publisher can maintain distribution-specific source packaging and submit it to a hosted service such as Launchpad PPA, Fedora Copr or Open Build Service.
* A distribution maintainer can adapt source packaging for an official archive and satisfy its dependency, build, review and licensing policies.

Official Debian packaging may flow downstream into Ubuntu via syncs or merges, but this is subject to release schedules, differences and archive policy. A PPA is a separate opt-in repository, not an automatic step towards either official archive. Similar distinctions apply to Fedora and downstream RPM distributions: inclusion in one does not guarantee inclusion in another.

## Tooling boundaries

Producer release metadata, recipe generation and artifact transport can be shared. Publication should nevertheless distinguish three separate responsibilities:

1. **Pull aggregation:** a receiver collects trusted producer assets and recipes into its own repository. [Pull Packager](https://arran4.github.io/pull-packager/) is an example.
2. **Repository publication:** a publisher builds indexes, signs metadata and makes binaries available. A recipe collection or website alone is not a native package feed.
3. **Push submission:** a publisher prepares and submits source packages, registry uploads or reviewed changes to a destination. Destination-specific credentials, permissions, review, idempotency, build status and publication policy matter.

A push tool need not replace a pull tool. They can share metadata and packaging components while keeping authority and credentials separate. Source packaging should not be implemented by simply renaming binary artifacts. Prefer native packaging tools and destination-specific validation.

## Admission and policy

Before any external submission, verify the destination's terms, contribution and AI policies, licensing, namespace ownership, signing requirements, supported architectures, source policy, security expectations and maintenance obligations. Automated recipe generation and AI-assisted contributions are different concepts. Permission for one is not necessarily permission for the other, and an independent repository's listing does not imply that its packages qualify for the official archive. Unknown policy should remain an unresolved question rather than assumed permission.

## Further reading

* [Gentoo repository directory](https://repos.gentoo.org/) and [overlay development guide](https://devmanual.gentoo.org/general-concepts/overlay/index.html).
* [NUR documentation](https://nur.nix-community.org/documentation/) and [Nixpkgs manual](https://nixos.org/manual/nixpkgs/stable/).
* [Homebrew taps](https://docs.brew.sh/Taps), [tap trust](https://docs.brew.sh/Tap-Trust) and [Interesting Taps](https://docs.brew.sh/Interesting-Taps-and-Forks).
* [Scoop buckets](https://github.com/ScoopInstaller/Scoop/wiki/Buckets) and [Scoop Directory](https://rasa.github.io/scoop-directory/).
* [Arch User Repository](https://wiki.archlinux.org/title/Arch_User_Repository), [submission guidelines](https://wiki.archlinux.org/title/AUR_submission_guidelines) and [unofficial repositories](https://wiki.archlinux.org/title/Unofficial_user_repositories).
* [WinGet manifests](https://learn.microsoft.com/en-us/windows/package-manager/package/manifest) and [Chocolatey package creation](https://docs.chocolatey.org/en-us/create/create-packages/).
* [Debian source package structure](https://www.debian.org/doc/manuals/debian-handbook/sect.source-package-structure.en.html), [Debian packaging tutorial](https://wiki.debian.org/SimplePackagingTutorial) and [Debian Mentors](https://mentors.debian.net/).
* [Launchpad package builds](https://ubuntu.com/docs/launchpad/user/how-to/packaging/build-deb-packages-in-launchpad/), [Fedora packaging guidelines](https://docs.fedoraproject.org/en-US/packaging-guidelines/), [Copr](https://copr.fedorainfracloud.org/) and [Open Build Service](https://openbuildservice.org/).
* [Flatpak documentation](https://docs.flatpak.org/), [Flathub submission](https://docs.flathub.org/docs/for-app-authors/submission) and [Snapcraft publication](https://snapcraft.io/docs/releasing-your-app/).
* [Repology](https://repology.org/) for cross-ecosystem package discovery.

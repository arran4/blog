---
title: "Package distribution models: source, binaries, repositories and registries"
date: 2026-12-13T10:40:00+11:00
draft: false
tags: ["packaging", "distribution", "package-managers", "automation"]
categories: ["software-development"]
---
<!-- cspell:words CGO Copr Flathub GoReleaser Nixpkgs OSTree pacman Repology Snapcraft WinGet -->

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

## Classification dimensions

Use the names directly. The dimensions are independent; no lookup codes are needed.

### Build policy and language support

* **Source-enforced:** a distribution normally requires a build from source under its packaging rules; exceptions are policy-specific.
* **Source-oriented:** source builds are the conventional model, with explicit accommodation for precompiled binaries. Gentoo and Nix belong here. A Gentoo overlay uses the same packaging system as the main tree, not a different build model.
* **Prebuilt-oriented:** the publisher normally supplies a binary or installer; the destination describes or repackages it.
* **Mixed:** different package types have substantially different normal paths. Homebrew formulae and casks, for example, should be distinguished within the same ecosystem.

Build policy is different from binary hosting. A source-enforced distribution may distribute almost exclusively binary packages to users. A source-oriented system may use binary caches, and a prebuilt-oriented system may use external download URLs.

Language integration is another independent dimension: a native build helper that fetches and pins a Go module graph is different from a distribution that expects dependencies to be separately packaged. Flutter additionally requires a compatible SDK, engine, native libraries and a reproducible dependency acquisition strategy. A general template cannot establish that a particular source build is valid.

### Binary location and native transport

* **Externally hosted binary:** recipes refer to upstream release assets or other external URLs.
* **Repository-hosted binary:** the destination serves installable packages using its native repository protocol.
* **Build-output cache:** a service caches compiled outputs, as with Nix substitutes or Homebrew bottles.
* **Source or recipe only:** the collection itself need not store binary artifacts.

A Git repository or catalogue website is not automatically a native package feed. Static HTTPS hosting can serve APT, RPM or pacman repository files if the layout, metadata, signing and client requirements are met; an OCI registry alone does not implement these protocols. A native transport adapter or HTTP gateway can bridge that gap. For example, [apt-transport-oci](https://github.com/AkihiroSuda/apt-transport-oci) allows compatible APT clients to read a signed repository from an OCI registry. Older clients require compatibility testing or a conventional HTTP endpoint. This approach avoids storing binaries in Git history.

### Governance and ecosystem integration

* **Official distribution archive:** the distribution maintains admission, build and publication infrastructure.
* **Distribution-affiliated community collection:** the ecosystem provides a recognised contribution or discovery system, with different review or support expectations from its official archive.
* **Hosted personal namespace:** a shared service builds or hosts publisher-controlled packages; for example, Ubuntu PPAs or Fedora Copr. The platform's operation does not imply endorsement of individual packages.
* **Independent repository:** the publisher controls its own repository and publication, whether using its own server or a general-purpose hosting provider.

These are not trust ratings. A Gentoo overlay registered in its repository directory is an independent repository recognised for discovery, not a main-tree or GURU package. A PPA has tightly integrated build and install tooling but is opt-in, outside the official Ubuntu archive.

### Publication

* **Pull aggregation:** a receiver retrieves approved producer release assets and definitions.
* **Git push:** a publisher updates a destination repository directly.
* **Reviewed submission:** another project approves proposed package changes.
* **Registry upload:** an authenticated publisher uploads a package.
* **Remote build submission:** a service receives sources or build definitions and builds them.
* **Repository publication:** a publisher indexes, signs and publishes installable artifacts.
* **Downstream import:** one distribution imports or adapts packaging from another.

Repository registration is an onboarding/discovery task, not routine package publication. A hosted build service can receive a push directly from a producer, or a receiver can pull artifacts from multiple producers and submit them centrally. Some services can also pull sources themselves.

### Discovery

* **Default package index:** users can search the usual configured source.
* **Federated package index:** combines packages from independently maintained repositories.
* **Repository directory:** lists repositories rather than necessarily indexing all packages.
* **Curated directory:** selectively lists noteworthy repositories.
* **Independent catalogue:** a site for one publisher or a configured set of publishers.
* **Cross-ecosystem index:** compares selected repositories from multiple ecosystems.

Discovery is not endorsement or permission to execute untrusted code.

## Comparing distribution routes

| Ecosystem and route | Build policy | Binary location | Governance | Publication / discovery |
| --- | --- | --- | --- | --- |
| Gentoo main tree | Source-oriented | External sources; distribution binary host available | Official archive | Reviewed submission; default index |
| Gentoo GURU | Source-oriented | External assets; repository-specific build/cache services | Distribution-affiliated community | Reviewed contribution; opt-in |
| Gentoo overlay | Source-oriented | External assets or optional binary host | Independent | Git/pull; repository directory |
| Nixpkgs | Source-oriented | Binary cache and external assets | Official collection | Reviewed submission; default index |
| NUR | Source-oriented | External assets; optional cache | Community federation | Repository registration; federated index |
| Homebrew Core formulae | Source-enforced with exceptions | Bottles and source URLs | Official collection | Reviewed submission; default index |
| Homebrew Cask | Prebuilt-oriented | Usually external binaries | Official collection | Reviewed submission; default index |
| Homebrew tap | Formula or cask policy | External assets or publisher bottles | Independent | Git/pull; curated directory or catalogue |
| Scoop buckets | Prebuilt-oriented | External assets | Official or independent | Reviewed submission or Git/pull; community discovery |
| WinGet community source | Prebuilt-oriented | External installers | Official platform collection | Reviewed submission; default index |
| Independent WinGet source | Prebuilt-oriented | External installers | Independent | Native source service; opt-in |
| Chocolatey Community | Prebuilt-oriented | Registry packages and external or embedded binaries | Community registry | Registry upload; default index |
| Arch official repositories | Source-enforced with exceptions | Distribution mirrors | Official archive | Maintainer submission; default index |
| AUR | Source-oriented | Recipes; external sources or binaries | Distribution-affiliated community | Per-package Git push; AUR index |
| Independent pacman repository | Prebuilt-oriented at publication | Publisher-hosted packages | Independent | Repository publication; wiki directory |
| Debian / Ubuntu official | Source-enforced with exceptions | Distribution mirrors | Official archive | Source upload, review, downstream import; default index |
| Ubuntu PPA | Source submission | Launchpad builds and hosts packages | Hosted personal | Remote build submission; opt-in |
| Independent APT repository | Prebuilt-oriented at publication | Publisher-hosted packages | Independent | Repository publication; opt-in |
| Fedora official | Source-enforced with exceptions | Distribution mirrors | Official archive | Source submission and review; default index |
| Fedora Copr | Source-oriented / configurable | Copr builds and hosts packages | Hosted personal | Remote build submission; opt-in |
| Independent RPM repository | Prebuilt-oriented at publication | Publisher-hosted packages | Independent | Repository publication; opt-in |
| Open Build Service | Target-dependent source builds | Build service hosts packages | Hosted personal or independent instance | Build submission or source retrieval; opt-in |
| Flathub | Source expectations with exceptions | Flathub | Community registry | Reviewed submission; configured remote |
| Independent Flatpak remote | Publisher-defined builds | Publisher-hosted OCI or OSTree | Independent | Repository publication; opt-in |
| Snap Store | Prebuilt-oriented at submission | Store-hosted snaps | Official platform registry | Registry upload; default store |
| npm / PyPI / crates.io | Language-specific source or binary artifacts | Registry-hosted artifacts | Ecosystem registry | Registry upload; default index |
| Go modules | Source-oriented | VCS and module proxy/cache | Distributed | Versioned source publication; module index |

These are typical routes rather than immutable admission rules. The same native package format may participate in several routes.

## Endpoint map

The following map groups publication destinations by who operates the package distribution service, not by where the source code lives.

```text
Producer release: sources, recipes, binaries, checksums
  |
  +-- Independent repositories (publisher-controlled)
  |     Git recipes: Gentoo overlay, Nix, Scoop, Homebrew, Arch recipes
  |     Native feeds: APT, RPM, pacman, Flatpak, WinGet source
  |     Optional catalogue: one or many repositories
  |
  +-- Hosted personal and community services
  |     Remote builds: Launchpad PPA, Copr, public OBS
  |     Recipe submission: AUR, Gentoo GURU
  |     Registry upload: Chocolatey, Snap Store, language registries
  |     Reviewed build: Flathub
  |
  +-- Official distribution collections
        Debian -> eligible Ubuntu syncs/merges
        Fedora, Gentoo, Arch, Nixpkgs, Homebrew, Scoop, WinGet

Discovery is a separate path: NUR federates recipes; directories
list repositories; curated lists select noteworthy projects.
```

A hosted personal build service is not an independent feed operated by the publisher, even though the publisher controls the namespace. OBS is a build and publication service, not merely a download proxy: it can retrieve source, build in configured target environments, and publish native repositories. It is also available as self-hosted software.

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

A push tool need not replace a pull tool. They can share metadata and packaging components while keeping authority and credentials separate. A package router could accept the same release artifacts either directly from a producer or by pulling them from multiple trusted producers, then invoke native publication tools for selected destinations. It can optionally generate a catalogue, without making site generation a prerequisite. Default configuration should be small, with destination capabilities explicitly opted in. Source packaging should not be implemented by simply renaming binary artifacts. Prefer native packaging tools and destination-specific validation. First-time registration, namespace claims and reviewed contributions require separate approval from repeatable updates.

## Admission and policy

Before any external submission, verify the destination's terms, contribution and AI policies, licensing, namespace ownership, signing requirements, supported architectures, source policy, security expectations and maintenance obligations. Distinguish deterministic recipe generation, AI-assisted authorship, CI execution, and automated external submissions. A destination may accept automated builds yet prohibit unattended contributions or AI-generated material. Permission for one is not necessarily permission for the other, and an independent repository's listing does not imply that its packages qualify for the official archive. Unknown policy should remain an unresolved question rather than assumed permission.

## Language build integration

Nix provides native language builders such as [buildGoModule](https://nixos.org/manual/nixpkgs/stable/#sec-language-go), which pins fetched dependencies with a hash and builds offline from those inputs. This differs from the official Debian Go packaging workflow, which typically expects distribution-packaged dependencies. A Go source recipe for Nix can therefore be simpler than a distribution-compliant Debian package, although CGO, system dependencies, version constraints and build flags still matter. The package metadata and build policy must remain target-specific.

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

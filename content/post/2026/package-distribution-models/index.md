---
title: "Package distribution models: source, binaries, repositories and registries"
date: 2026-12-14T11:20:00+11:00
draft: false
tags: ["packaging", "distribution", "package-managers", "automation"]
categories: ["software-development"]
---
<!-- cspell:words Copr eclasses Flathub GURU Lintian namcap Nixpkgs OSTree pacman Repology Snapcraft TXTAR vendored WinGet -->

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

Describe each route using the property names directly. These are independent properties, not a hierarchy or a score. The same package manager can have several distribution routes, and one route can support more than one build or hosting model.

### Build policy

Build policy describes what a destination expects to be built, and by whom.

* **Source-enforced:** the destination normally requires the software to be built from source under its own packaging rules, subject to explicit exceptions.
* **Source-oriented:** building from source is conventional, but precompiled software can be packaged explicitly. Gentoo and Nix belong here. An independent Gentoo overlay uses the same native packaging system as the main tree, even if it chooses a different admission policy.
* **Prebuilt-oriented:** the publisher normally supplies the compiled program or installer, and the destination describes, repackages or distributes it.
* **Publisher-defined:** the repository operator determines the build policy, subject to the technical requirements of the package format and any hosting terms.

These descriptions apply to the admission and build process, not to what an end user downloads. Debian normally builds accepted source packages into binaries; that does not make its official archive prebuilt-oriented. A Gentoo binary package host similarly does not change the conventional source-oriented nature of the ebuild ecosystem.

### Language and build-system support

This is independent of source policy. A distribution can require source builds without providing equally convenient tooling for every language.

| Property | Questions to ask |
| --- | --- |
| Native build helper | Is there an existing builder, class, macro or hook for this build system? |
| Toolchain availability | Are compatible compiler, SDK, engine and native libraries available? |
| Dependency acquisition | Are dependencies individually packaged, vendored, fetched as a pinned graph or supplied by the build environment? |
| Build isolation | Can dependency fetching be separated from network-free compilation? |
| Application integration | Are generated files, build tags, plugins, desktop integration and native bindings supported? |
| Verification | Can the build and installation be tested for each supported architecture? |

For example:

| Build system | Nix | Distribution-specific packaging considerations |
| --- | --- | --- |
| Go modules | `buildGoModule` supports a separately fetched, hash-pinned dependency graph; vendored source is another option. | Gentoo has Go eclasses. Official Debian commonly uses `dh-golang` and distribution-packaged dependencies. Fedora has its own Go packaging and dependency policies. |
| Dart / Flutter | `buildFlutterApplication` supports packaged Flutter toolchains and pinned Pub dependencies. | A compatible SDK, engine, plugins and native libraries must be available. A generic source template is not proof that a Flutter build works on the target distribution. |
| CMake | The generic Nix builder supports a CMake setup hook and declared native build inputs. | CMake is well supported by conventional source packaging systems, but native dependencies, install layout and optional features still vary. |

Nix is particularly interesting because its language builders and dependency graph can avoid the need to create a separate distribution package for every Go module. It still has a source-oriented packaging model, and its binary cache distributes the results of Nix builds rather than arbitrary release archives. See the [Nixpkgs manual](https://nixos.org/manual/nixpkgs/stable/), [Flutter packaging guidance](https://wiki.nixos.org/wiki/Flutter) and [Debian Go packaging team](https://go-team.pages.debian.net/).

A build profile should describe the actual source build and its dependencies. It should not be inferred solely from a file extension, a project language or the existence of a working binary release.

### Binary location

* **Externally hosted binary:** a recipe refers to an installer or archive hosted by the application upstream or another service.
* **Repository-hosted binary:** the package repository or registry holds the installable payload.
* **Build-output cache:** a cache stores already built outputs, such as Nix substitutes or Homebrew bottles.
* **Source or recipe only:** the collection contains source or packaging definitions; it does not need to hold compiled artifacts.

Some routes combine these. Chocolatey can hold the package archive while its installation script retrieves an external application installer. A Homebrew tap can contain only formulae and casks, while the actual downloads come from release assets or a bottle service.

### Hosting and transport

Hosting describes where files are stored; transport describes how a native client obtains them. A package repository can be publisher-controlled even when its storage is provided by a commercial or community hosting service.

| Hosting option | Suitable contents | Client considerations |
| --- | --- | --- |
| Git repository | Recipes, metadata and small source files | Native recipe discovery where supported; not automatically a binary feed |
| Release asset storage | Versioned source archives, binaries and checksums | Clients or recipes need resolvable download URLs |
| Static HTTPS or object storage | Native repository layouts, metadata, keys and payloads | APT, RPM and pacman clients can consume the appropriate HTTP layouts |
| OCI registry | Content-addressed artifacts, images and supported package formats | Requires native OCI support, a transport adapter or a gateway |
| Hosted native service | Service-specific recipes, builds, package feeds or registries | Use the service's native client and authentication model |

A generated website is a catalogue unless it also provides the native protocol and metadata required by the package manager. GitHub Pages and Cloudflare Pages can serve static catalogues, but binary hosting is not a prerequisite for either. Object storage can be a better fit for larger package repositories. Avoid retaining large binary releases in Git history when release assets, object storage or an appropriate registry can serve them instead.

For APT, [apt-transport-oci](https://github.com/AkihiroSuda/apt-transport-oci) is an example of a transport adapter. It allows compatible APT clients to access a repository stored in an OCI registry. It does not replace APT indexes, repository signatures or package verification. Check whether the transport is available in the intended client release, how it is installed and which architectures are supported before selecting it. An OCI registry containing RPM or pacman artifacts does not automatically provide a usable RPM or pacman repository.

A transport and its bootstrap requirements are important user-facing properties. Requiring an additional transport plugin can be an acceptable forward-looking choice, but is not equivalent to a repository that works with a default installation.

### Governance

Governance describes who owns the namespace, decides what is admitted and maintains the publication process.

* **Distribution-governed collection:** the primary ecosystem sets the admission and maintenance rules.
* **Community-governed collection or federation:** a shared project sets its own participation rules, while packages or repositories may have independent maintainers.
* **Hosted personal namespace:** a shared service hosts or builds packages under the publisher's account or project.
* **Independent repository:** the publisher controls the collection, even if it rents or uses somebody else's infrastructure.

These are not trust ratings. A registry may be official to a platform while individual packages are independently maintained.

### Ecosystem involvement

Governance alone does not describe the relationship with a distribution. Record whether the collection is:

* part of the default supported package collection;
* a distribution-affiliated community contribution system;
* a distribution-provided but opt-in build or hosting service;
* an independent repository recognised by a distribution directory or index;
* an independent repository with no formal relationship to the distribution.

Gentoo illustrates the distinction: main-tree packages, GURU contributions and registered personal overlays use the same native package format but have different admission, support and publication arrangements. Ubuntu PPAs are operated through a distribution-affiliated service with native installation tooling, but are not packages admitted into the official Ubuntu archive. A directory listing does not imply that the distribution builds, mirrors, supports or endorses the listed packages.

### Discovery

* **Default package index:** packages are searchable through a normally configured collection.
* **Federated package index:** combines packages from separately maintained repositories, such as NUR.
* **Repository directory:** lists repositories, rather than necessarily indexing all individual packages.
* **Curated directory:** selectively lists noteworthy repositories, such as Homebrew's Interesting Taps.
* **Independent catalogue:** a publisher's own searchable catalogue, possibly aggregating an explicit list of repositories.
* **Cross-ecosystem index:** compares selected repositories across package managers.

Discovery is not a distribution transport or a grant of trust. A crawler should avoid executing untrusted recipes simply to discover their metadata. Registering a repository in a directory and submitting a package into a default package collection are two different operations.

### Publication mechanism

* **Pull aggregation:** a receiver retrieves approved producer release assets and package definitions.
* **Git push:** a publisher updates a destination repository directly.
* **Reviewed submission:** a publisher proposes changes for another project's approval.
* **Registry upload:** an authenticated publisher uploads a package to a registry.
* **Remote build submission:** a service receives source packages or build definitions, builds them and may publish the result.
* **Service-managed source retrieval:** a build service retrieves sources from a configured repository, periodically or in response to an event.
* **Native repository publication:** a publisher generates indexes, signs metadata as required and publishes the installable files.

A route can use multiple mechanisms. A central receiver may pull a release, upload a source package to a build service and publish a catalogue of the resulting builds. The fact that the receiver pulls does not mean the destination's submission protocol is also a pull.

### Downstream inheritance

Downstream inheritance describes whether packages or packaging definitions pass between distributions, and under what rules. It is not a property of a file format.

For example, Ubuntu can [sync or merge eligible Debian source packages](https://documentation.ubuntu.com/project/how-ubuntu-is-made/processes/merges-and-syncs/) into its own archive. Release schedules, Ubuntu-specific changes and archive rules affect that process. Inclusion in Debian does not guarantee immediate inclusion in every Ubuntu release or derivative. A PPA is an independent opt-in publication path; it does not feed the official Debian or Ubuntu archive automatically.

Distinguish the reuse of a recipe from the inheritance of a maintained package, and both from the reuse of a compiled binary.

## Comparing distribution routes

This table describes typical publication routes. It separates ecosystem involvement from governance and distinguishes discovery from publication; a particular package may use several routes concurrently.

| Route | Build policy | Binary location | Governance | Ecosystem involvement |
| --- | --- | --- | --- | --- |
| Gentoo main tree | Source-oriented | Sources and optional official binary packages | Distribution-governed | Default collection |
| Gentoo GURU | Source-oriented | External assets; build services where available | Community collection | Distribution-affiliated |
| Independent Gentoo overlay | Source-oriented | External assets or independent binary host | Independent | Directory registration possible |
| Nixpkgs | Source-oriented | Nix cache and external assets | Primary ecosystem | Default collection |
| NUR | Source-oriented | External assets; optional caches | Community federation | Opt-in; indexes independent repositories |
| Homebrew Core formulae | Source-enforced with exceptions | Bottles and source URLs | Primary ecosystem | Default collection |
| Homebrew Cask | Prebuilt-oriented | Usually external installers | Primary ecosystem | Default collection |
| Independent Homebrew tap | Formula or cask dependent | External assets or publisher bottles | Independent | Opt-in; curated discovery possible |
| Scoop official buckets | Prebuilt-oriented | External assets | Primary ecosystem | Recognised official buckets |
| Independent Scoop bucket | Prebuilt-oriented | External assets | Independent | Opt-in; community discovery possible |
| WinGet community source | Prebuilt-oriented | External installers | Platform-governed | Default community source |
| Independent WinGet source | Publisher-defined packaging | Usually external installers | Independent | Opt-in native source |
| Chocolatey Community | Prebuilt-oriented | Registry package, external or embedded installer | Community registry | Default community feed |
| Arch official repositories | Source-enforced with exceptions | Distribution mirrors | Distribution-governed | Default collection |
| AUR | Source-oriented | Recipes; external sources or binaries | Community maintainers | Distribution-affiliated |
| Independent pacman repository | Publisher-defined | Publisher-hosted binary packages | Independent | Opt-in; wiki registration possible |
| Debian and Ubuntu official archives | Source-enforced with exceptions | Distribution mirrors | Distribution-governed | Default collections |
| Ubuntu PPA | Source submission | Launchpad builds and hosts binaries | Hosted personal | Distribution-affiliated; opt-in |
| Independent APT repository | Publisher-defined | Publisher-hosted binary packages | Independent | Opt-in native feed |
| Fedora official repositories | Source-enforced with exceptions | Distribution mirrors | Distribution-governed | Default collection |
| Fedora Copr | Source-oriented or configurable | Copr builds and hosts packages | Hosted personal | Distribution-affiliated; opt-in |
| Independent RPM repository | Publisher-defined | Publisher-hosted binary packages | Independent | Opt-in native feed |
| Open Build Service (OBS) | Target-dependent source builds | Build service hosts packages | Hosted personal or independent | Target-dependent; opt-in |
| Flathub | Source expectations with exceptions | Flathub remote | Community-governed | Configured remote; often preconfigured |
| Independent Flatpak remote | Publisher-defined | OSTree or supported OCI hosting | Independent | Opt-in remote |
| Snap Store | Prebuilt-oriented at submission | Store-hosted snaps | Platform-governed | Default store |
| npm / PyPI / crates.io | Language-specific | Registry-hosted package archives | Ecosystem registries | Default language registry |
| Go modules | Source-oriented | VCS and module proxy/cache | Distributed | Native module resolution |

| Route family | Publication mechanism | Discovery | Native transport or interface |
| --- | --- | --- | --- |
| Independent Gentoo, Scoop, Nix and Homebrew recipes | Git or pull aggregation | Configured repository; optional directory/federation | Native recipe retrieval and external downloads |
| NUR | Manual repository registration; subsequent automatic indexing | Federated package index | Nix expressions and package inputs |
| Arch AUR | Per-package Git push | AUR search | Git recipe retrieval |
| Independent APT, RPM and pacman repositories | Native repository publication | Opt-in; optional directory | HTTP repository layout; OCI adapter where supported |
| Independent Flatpak remote | Native repository publication | Configured remote | OSTree or supported OCI transport |
| WinGet and official Homebrew collections | Reviewed submission | Default index | Native catalogue plus package downloads |
| Chocolatey, Snap and language registries | Registry upload | Registry search | Native package feed or registry |
| PPA, Copr and OBS | Remote build submission or service-managed retrieval | Opt-in or service search | Service-produced native feeds |
| Official Debian, Fedora and Arch archives | Maintainer submission and distribution builds | Default index | Distribution mirrors |

The tables are not an admission checklist. For example, a service may support both uploading source packages and retrieving source directly from Git. Different instances of the same service may have different restrictions.

## Endpoint map

The following map groups destinations by who operates the distribution service, not by where the application source lives.

```text
Application releases: sources, recipes, binaries, checksums
  |
  +-- Independent repositories (publisher-controlled)
  |     Recipe collections: Gentoo, Nix, Scoop, Homebrew, Arch
  |     Native feeds: APT, RPM, pacman, Flatpak, WinGet
  |     Optional package catalogue
  |
  +-- Community and hosted services
  |     Remote builds: PPA, Copr, public OBS
  |     Recipe submission: AUR, Gentoo GURU
  |     Registry upload: Chocolatey, Snap, language registries
  |     Reviewed builds: Flathub
  |
  +-- Official distribution collections
        Debian -> eligible Ubuntu syncs/merges
        Fedora, Gentoo, Arch, Nixpkgs, Homebrew, Scoop, WinGet

Discovery is independent: federations index packages;
directories list repositories; catalogues present them.
```

OBS is a build and publication service, not merely a download proxy: it can retrieve sources, build them in configured target environments and publish native repositories. The public instance is a hosted service, while its software can also be operated independently. Neither OBS nor Copr automatically submits packages into the official archives of its build targets.

## Distribution-specific source packages

Debian's common non-native source format uses a `.dsc` control file, upstream `.orig.tar.*` archive and `.debian.tar.*` packaging archive. The packaging directory defines dependencies, build rules, changelog, licensing and patches. A source upload can also require signed `.changes` metadata. A binary `.deb` generated by a release tool is not a substitute for a Debian source package.

RPM packaging uses a spec file, original sources and any patches. A source RPM (`.src.rpm`) bundles the sources and packaging metadata needed by the build process; distribution build tools produce architecture-specific binary RPMs. A binary RPM is not a source RPM.

This creates independent publication paths:

* A publisher can use compiled release assets to construct a signed independent APT or RPM binary repository.
* A publisher can submit native source packages to a hosted build service such as Launchpad PPA, Fedora Copr or OBS.
* A distribution maintainer can adapt source packaging for an official archive and satisfy its own dependency, build, review and licensing policies.

One release can supply both binary and source artifacts. A generic source template can be a useful starting point, but source packaging must remain opt-in until its build rules, dependencies and native verification are established. It must not be advertised as a verified distribution package merely because it was generated successfully.

## Pull, push and route architectures

A useful distribution system should have a small initial setup and allow complexity to be introduced progressively. Producing package definitions, collecting them, publishing them and operating a catalogue are separate responsibilities. They do not all need to be separate applications, but they should not depend on one another unnecessarily.

| Responsibility | Role |
| --- | --- |
| Generate Packager | A possible shared generation component: derive recipes, metadata and optional source packages from the producer's release inputs. |
| Pull Packager | In release mode, generate and publish package assets alongside the application release. In receive mode, retrieve selected release assets and aggregate them into a publisher-controlled package repository. |
| Push Packager | A producer-local publishing workflow submits artifacts directly to one or more destinations. |
| Route Packager | A central publishing workflow pulls selected release assets, validates them and submits them to configured external destinations. |
| Repository publication | Build the native repository indexes, sign metadata and publish the necessary artifacts. |
| Catalogue generation | Render a browsable or searchable catalogue of one or several repositories. |

[Pull Packager](https://arran4.github.io/pull-packager/) is an example of the pull model. Generate Packager, Push Packager and Route Packager are names for possible architectural roles here, not claims that separate tools or every described integration are already available.

### Producer and receiver boundaries

#### Repository state

[![Static repository state showing tooling, application repositories, Git trees, release assets, independent receivers and external storage](repository-state.svg)](repository-state.png)

[Open the full PNG](repository-state.png) · [Editable SVG](repository-state.svg)

The state diagram describes what exists and where it belongs, without prescribing an execution sequence. Each application repository has its own Git tree and release assets. Package collections are independent repositories, not forks of the packaging tools; external storage and publishing authority are separate. Proposed components are marked with dashed borders.

#### Data flow

[![Release artifact flow through native verification, independent package receivers and proposed central routing](repository-data-flow.svg)](repository-data-flow.png)

[Open the full PNG](repository-data-flow.png) · [Editable SVG](repository-data-flow.svg)

The process diagram shows Go, Flutter and CMake as illustrative build profiles, not requirements for particular build tools. An existing release workflow builds the application; Pull Packager's release mode generates and publishes the packaging assets into the application release. Each named receiver independently repeats the illustrated staging and native verification pattern, while a separate routing instance can consume the same releases concurrently. The routing destinations are examples subject to their own capabilities and admission policies; they do not imply implemented adapters or permission to submit. Solid arrows show data or workflow transitions. Dashed arrows show optional or proposed flows or access to publication credentials. Release assets and registry binaries are not stored in Git history.

With public releases, a receiver can often fetch producer artifacts using ordinary public download access, without requiring an additional cross-repository token or a change to every producer. The receiver still needs its own normal permissions to publish to its own repository or registry. Private artifacts, authenticated registries and API rate limits may introduce additional configuration.

A producer-local push workflow is convenient when a single application has one destination. With several applications and several destinations, it can require distributing external credentials to many repositories. A central Route Packager keeps destination permissions in a smaller number of purpose-built publishing workflows, and producers need not know every destination in advance.

Centralisation does not mean one unrestricted credential. Separate read-only retrieval and untrusted build or verification jobs from privileged publication jobs. Scope credentials to their destination, use protected environments when appropriate and bind publication to the exact validated version and checksums. Do not execute third-party package recipes in a job that holds publication secrets.

Some build services can retrieve source themselves. Where that is simpler, a router can trigger a build or reconcile build state using the native service interface instead of downloading and re-uploading every file. A separate packaging Git repository is useful if it represents maintained source definitions or desired state, but need not be introduced solely to forward artifacts.

### Progressive configuration

The simplest useful workflow should be the starting point, not the final result of a long configuration exercise.

1. Publish ordinary releases using the existing application build workflow.
2. Select a repository or destination using a receiver action's ordinary inputs.
3. List the public producer repositories to receive from.
4. Enable additional capabilities only when needed: source builds, signing, extra destinations, unusual architecture mappings or package-specific overrides.

For an existing receiver, adding another compatible producer should ideally be as simple as adding a line to a source list:

```text
https://github.com/example/application
https://github.com/example/another-application
```

No producer should need to know which consumers have subscribed to it. Where feasible, use a native client or existing library for each destination instead of reimplementing the protocol.

Keep different configuration responsibilities distinct:

| Configuration layer | Purpose | Typical home |
| --- | --- | --- |
| Endpoint capabilities | Supported artifacts, transports, build policy, native validation and publication mechanisms | Built-in destination definitions |
| Service instance | Specific repository, namespace, target releases or architectures | Action inputs; advanced service configuration |
| Producer metadata | Package name, licence, description, artifacts, versions and checksums | Release metadata and package configuration |
| Build profile | Language-specific source construction, dependency handling and build options | Defaults and optional producer overrides |
| Routing | Selected sources, destinations, inclusions and exclusions | Source list and action inputs; optional complex rules |
| Credentials and trust | Signing, upload credentials and approval rules | Protected secrets and publishing environments |
| Catalogue | Rendering, search and aggregation preferences | Independent optional site configuration |

Package-focused overrides can be kept in a text archive (for example, TXTAR), rather than requiring every producer to understand the receiver's complete routing configuration. Simple destination selection should remain in the action inputs. A missing optional signing key may permit an explicitly unsigned local staging workflow; it must never silently downgrade an established signed channel or bypass a destination's signing requirement.

A getting-started guide should distinguish creating a new receiver from adopting an existing repository, include copyable commands for the supported setup paths and introduce advanced options only after the default workflow is useful. Documentation must distinguish implemented, experimental and conceptual targets.

### Validate before publishing

Native verification is part of the distribution contract, not a package-specific exception. Prefer native tools, such as `namcap` for Arch, Nix evaluation and builds, `brew audit`, `winget validate`, Lintian and RPM linting. A linter alone does not prove that the package installs or runs.

Verification can select changed packages on pull request creation and updates, with a full-repository evaluation when shared metadata or build definitions change. A receiver that stages a new version should verify the staged candidate before proposing or publishing it. Retain the last working package if a candidate fails; do not silently publish an unverified replacement. Where policy permits, publication can reuse the exact verified artifact instead of unnecessarily rebuilding the same inputs after a merge.

## Admission, AI and automation policies

Before external publication, check the service's current terms, package ownership, licence and redistribution rules, supported platforms, source requirements, signing expectations, review process and ongoing maintenance obligations.

In particular, do not treat AI usage and automation as one policy:

| Policy property | What to establish |
| --- | --- |
| Application authorship | Whether AI-assisted or generated application code affects eligibility |
| Packaging authorship | Whether AI-assisted recipes, metadata or patches are permitted |
| Deterministic generation | Whether programmatically generated recipes and manifests are accepted |
| Build automation | Whether unattended CI builds and verification are permitted |
| Submission automation | Whether automated accounts, uploads or update pull requests are accepted |
| Registration and ownership | Whether first registration or namespace claims require manual steps |
| Review and disclosure | Whether human review, attribution, disclosure or approval is mandatory |
| Service access | Permitted authentication, API usage, rate limits and other service conditions |

These properties can differ for first-time admission, routine updates, documentation and communications. A service can permit CI to build and test packages while requiring human approval before a submission. Another can accept deterministic generated manifests while restricting AI-authored contributions. See, for example, [Homebrew's responsible AI guidance](https://docs.brew.sh/Responsible-AI-Usage) and [Flathub's submission requirements](https://docs.flathub.org/docs/for-app-authors/requirements).

Check the relevant policy for the actual destination, including the distinction between an official distribution archive and an independent repository directory. Treat unknown permissions as unresolved; do not interpret the availability of an API or a successful local build as permission to submit. Registration, namespace claims and initial external submissions should be separate, explicitly approved operations.

## Choosing a distribution route

For a new application, start from the intended user and installation experience rather than from the number of possible destinations.

An independent recipe repository can provide a low-effort route for externally hosted binaries. A signed binary repository can provide native upgrades without requiring the user to build from source. A hosted build service can add source-built distribution packages without operating a separate build farm. Official inclusion may improve discovery and downstream reach, but also brings policy, review and maintenance responsibilities.

A project can use these routes concurrently. For instance, a Go utility can publish ordinary binaries and a Debian source package in its existing release, use a pull receiver to build an independent APT repository, and later route the source package to a PPA. The Debian source package and its native build remain separate from the binary publication. A Flutter project can retain its existing compiled release while introducing an experimental source profile for a suitable destination. Neither requires changing the other producers or sharing external publishing credentials with them.

The aim is not to invent a universal packaging format. It is to reuse native ecosystems while providing a consistent, low-configuration way to select and combine their distribution routes.

## Further reading

* [Gentoo repository directory](https://repos.gentoo.org/) and [overlay development guide](https://devmanual.gentoo.org/general-concepts/overlay/index.html).
* [NUR documentation](https://nur.nix-community.org/documentation/) and [Nixpkgs manual](https://nixos.org/manual/nixpkgs/stable/), including its Go, Dart, Flutter and CMake build documentation.
* [Homebrew taps](https://docs.brew.sh/Taps), [tap trust](https://docs.brew.sh/Tap-Trust) and [Interesting Taps](https://docs.brew.sh/Interesting-Taps-and-Forks).
* [Scoop buckets](https://github.com/ScoopInstaller/Scoop/wiki/Buckets) and [Scoop Directory](https://rasa.github.io/scoop-directory/).
* [Arch User Repository](https://wiki.archlinux.org/title/Arch_User_Repository), [submission guidelines](https://wiki.archlinux.org/title/AUR_submission_guidelines) and [unofficial repositories](https://wiki.archlinux.org/title/Unofficial_user_repositories).
* [WinGet manifests](https://learn.microsoft.com/en-us/windows/package-manager/package/manifest) and [Chocolatey package creation](https://docs.chocolatey.org/en-us/create/create-packages/).
* [Debian source package structure](https://www.debian.org/doc/manuals/debian-handbook/sect.source-package-structure.en.html), [Debian packaging tutorial](https://wiki.debian.org/SimplePackagingTutorial) and [Debian Mentors](https://mentors.debian.net/).
* [Launchpad package builds](https://ubuntu.com/docs/launchpad/user/how-to/packaging/build-deb-packages-in-launchpad/), [Fedora packaging guidelines](https://docs.fedoraproject.org/en-US/packaging-guidelines/), [Copr](https://copr.fedorainfracloud.org/) and [Open Build Service](https://openbuildservice.org/).
* [Flatpak documentation](https://docs.flatpak.org/), [Flathub submission](https://docs.flathub.org/docs/for-app-authors/submission) and [Snapcraft publication](https://snapcraft.io/docs/releasing-your-app/).
* [APT OCI transport](https://github.com/AkihiroSuda/apt-transport-oci) and [Ubuntu archive syncs and merges](https://documentation.ubuntu.com/project/how-ubuntu-is-made/processes/merges-and-syncs/).
* [Repology](https://repology.org/) for cross-ecosystem package discovery.

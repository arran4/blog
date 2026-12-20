---
title: "How to Compare Linux Distributions Without Comparing Reputations"
date: 2026-12-20T12:00:08Z
draft: true
description: "What a distribution promises, what it automates, and who pays when something goes wrong."
tags: ["linux", "gentoo", "nixos", "arch-linux", "fedora", "opensuse", "benchmarking"]
categories: ["Linux"]
---

<!-- cspell:words antiX ArchWiki AUR backport backports bootloader Btrfs distro distros dual-boot firmware glibc Guix musl NixOS nixpkgs onboarding openQA preregister preregistered Rawhide Repology Snapper Tumbleweed Wayland Workstation -->

A Linux distribution does something more revealing than install a kernel: it decides which problems its maintainers will solve in advance, which decisions they will leave to you, and what you can do when the agreement breaks down. That division of labour is a better basis for comparison than whether the distribution is called stable, minimal or advanced.

Consider a laptop that boots after an update but will not wake from suspend. Which machine is better: the one that catches the problem before shipping, the one you can roll back in a minute, or the one whose maintainers can get a fix to you first? A person giving a presentation tomorrow has a different answer from someone debugging the driver. A distribution can be excellent at all three, but they are three claims, and each needs its own evidence.

This is an argument about **fit**, not a set of universal winners. Project documentation establishes how the systems are designed. Public repository data can tell us something narrower about their packaging. Neither tells us which system will cost a particular person less time over a year. I have not run the comparative benchmark proposed below.

## Decide what you are trying to buy

The first step is to specify an ordinary week on the system. A programmer maintaining a set of consistent development machines, a family member who needs their printer and webcam, and an operator running a small dedicated server do not have the same definition of success. Do not average their needs into an imaginary person. Start with hard requirements, then compare the remaining systems on the things you actually care about.

| Question | Evidence worth collecting | What it does not tell you |
| --- | --- | --- |
| Can I use the machine? | Install and boot on the exact model; exercise graphics, firmware, Wi-Fi, sleep and required peripherals. | A broad architecture list cannot establish that a specific laptop resumes correctly. |
| Can I get the software I need? | Check a fixed list of tools, versions and plug-ins; identify the supported channel and any vendor ABI requirements. | A large package index does not mean your required binary works. |
| How much attention does it demand? | Record setup time, recurring maintenance minutes, manual interventions and time waiting for builds separately. | An experienced operator’s first run does not predict a newcomer’s twentieth. |
| What happens when I make a mistake? | Time a recovery to a working workload; verify user data and application state afterward. | A successful boot into an old system is not necessarily a complete recovery. |
| How soon does change arrive? | Track a fixed set of upstream releases, their first installable builds, and the selected supported branch. | A recent version is not necessarily safer or better integrated. |
| What support will I really have? | Read the release lifecycle, package-scope advisories and documentation; try a real troubleshooting task. | A roadmap, a busy forum and an open issue count are not operational outcomes. |

These tests also expose weights we usually leave implicit. If a computer is a means to a job, recovery time may matter more than getting the new compiler today. If packaging is part of the job, visible machinery and control are worth some friction. If a commercial application will not load, its requirements are a veto, not a weak mark left over after an impressive score elsewhere.

## The rolling release I would put on more shortlists

**openSUSE Tumbleweed is underrated as a candidate for a current daily driver with an engineering budget for testing and recovery.** That is a judgement about what should make a shortlist, not a claim to know its popularity or comparative incident rate.

The [Tumbleweed updating guide](https://doc.opensuse.org/documentation/tumbleweed/updating_upgrading_reverting/) makes a useful distinction. A distribution snapshot is a released batch of updates, tested together through [openQA](https://en.opensuse.org/openSUSE%3AOpenQA). A filesystem snapshot is a record of local disk state; with the documented Btrfs and Snapper setup, that supports system recovery. The first is a gate before a bundle reaches users. The second is a way back after a change reaches yours. It is worth having both. It is also possible for both to miss the same proprietary driver or unusual peripherals, and local rollback does not necessarily include every mounted filesystem or undo an external service’s writes.

A fair comparison gives Tumbleweed serious competitors:

- **Arch** offers a deliberately minimal [official x86-64 system](https://archlinux.org/about/), rolling binary packages and direct control over the installation. Its [project news](https://archlinux.org/news/) is part of the operating experience, not just something to read before installing. This can be a good bargain for someone who likes a small, legible system and keeps up with its maintenance conventions. It is not a weaker version of Tumbleweed; it makes different choices about what the user assembles and monitors.
- **Fedora Workstation** is the better candidate when a supported release boundary is worth more than continuous updates to the whole stack. It still serves users who need a contemporary desktop. [Fedora’s release engineering documentation](https://fedoraproject.org/wiki/ReleaseEngineering/Overview) distinguishes the Rawhide development tree from the releases derived from it. Workstation should compete with Tumbleweed as a daily driver; Rawhide is useful as a comparator for development-branch freshness, not a stand-in for Workstation.
- **Gentoo** becomes more attractive when the point is to control what gets built and what depends on what. Profiles, keywords and masks make freshness a package-and-configuration decision, not a single date assigned to Gentoo. [Portage’s emerge manual](https://dev.gentoo.org/~zmedico/portage/doc/man/emerge.1.html) documents both source and binary paths; the [USE flag guide](https://devmanual.gentoo.org/general-concepts/use-flags/) shows why optional functionality changes the dependency graph. An eligible binary can save a build. A configuration that diverges from what the binary builder provides can bring that work back. Gentoo is not simply a slower way to install the same set of packages.

An obvious hypothesis is that a tested batch and a supported rollback route improve the experience of keeping a system current. The first clause would show up in escaped regressions; the second in recovery time. Neither the existence of openQA nor a set of impressive public test logs proves Tumbleweed has fewer regressions than Arch, Fedora or Gentoo. To show that, compare the same work on the same hardware, count failures that reach users, and record how much actual recovery they require.

## The least useful thing to call an expert distribution

**Arch is overrated as a universal recommendation for experts.** The target of the criticism is the recommendation, not Arch, and not a measured belief held by most Linux users. There are plenty of good reasons to choose it. Being good at Linux is not, on its own, one of them.

Arch is an excellent candidate if you want a rolling binary base you assemble yourself, a large body of community technical documentation, and access to software outside the official repositories. The [Arch User Repository documentation](https://wiki.archlinux.org/title/Arch_User_Repository) distinguishes user-contributed build recipes from official packages. That distinction survives even if a helper makes both installs look like one command: somebody must decide whether the recipe, upstream source and ongoing maintenance are acceptable.

Expertise often changes the decision in the other direction. A skilled operator may prefer Debian so allies can rebuild a service on a known release, Fedora so a team can share a desktop baseline, NixOS so machine differences are visible in versioned configuration, or Gentoo so build variants are intentional rather than incidental. Preferring fewer opportunities for discretionary maintenance is not a lack of skill. It may be what skill is for.

I would withdraw this judgement for a specified task if Arch’s control or package access saved more time than its maintenance cost, or if the allegedly lower-maintenance competitor failed a hard requirement. I would not try to settle it by counting screenshots or reciting installation difficulty.

## Two different kinds of steepness

**NixOS can be a steeper conceptual move; Gentoo can require more recurring work.** Those are defensible impressions about the designs, not measured rankings of beginner difficulty or maintainer time.

[Nix’s architecture](https://nixos.org/guides/how-nix-works/) puts build outputs in a distinct store and makes profile changes into switches between generations rather than replacements of the same files in place. NixOS extends that idea to system configuration. The payoff is strongest when you want to review configuration changes, repeat a setup, or return to a prior generation. The learning curve is not just syntax. It is figuring out which layer owns an apparently simple change: a package definition, a module option, a service’s data, a locked input or a mutable file. A vendor binary that assumes a conventional library layout can make that distinction practical very quickly. The [GNU Guix manual](https://guix.gnu.org/manual/en/guix.pdf#page=47) offers a worthwhile comparison: system generations and rollback are not exclusive to Nix, even though the configuration ecosystem is different.

Gentoo's decisions look more familiar to someone who understands a conventional system: a feature toggle, a dependency, a package mask, a compiler choice. But many such decisions add up. Two users can both run Gentoo and have quite different rebuild budgets. A machine close to its selected binary package configuration and one built around deliberate source variants should not be averaged into a single Gentoo result. Binary packages do not erase Gentoo’s differentiator; they let you decide where a source build pays for itself.

A useful test gives two groups the same tasks: install a service, add a package with a particular feature, move the setup to a second machine, recover from a bad change. Separate failed first attempts and documentation searches from steady-state work after training. NixOS might lose the first hour and win the next six months; Gentoo might do the reverse for a particular configuration, or have no disadvantage on a binary-heavy setup at all.

## Footprint is not desktop readiness

[Alpine](https://www.alpinelinux.org/about/) deliberately builds around musl and BusyBox and splits packages to keep installations small. Those choices make sense for tightly scoped systems where service and dependency requirements are known. They also impose a compatibility question: if a vendor supplies a glibc-targeted binary or your automation depends on GNU-specific utilities, you need to test it rather than infer compatibility from the word Linux. Alpine is not incapable of a desktop. Its footprint is not, by itself, proof that it is the best use of an afternoon refurbishing a laptop.

[antiX](https://antixlinux.com/about/) starts with a different unit of work: a lightweight, usable desktop on old or limited hardware. Compare it with Alpine for a graphical workload only after setting a common finish line: same browser session, wireless network, suspend/resume, printing or video call if needed, and a suitable update path. Measure idle memory and disk footprint, then peak memory and time to complete the work. A light base system with the same heavy web workload can converge surprisingly quickly; the relevant claim needs a workload rather than an image size.

[Kali’s own guidance](https://www.kali.org/docs/introduction/should-i-use-kali-linux/) is the strongest reason I would call it a **poor fit for a beginner’s ordinary desktop**. Its focus is security work, and its maintainers explicitly caution against treating it as the general-purpose learning desktop it is sometimes made out to be. Fedora Workstation or a conventional Debian desktop has a more relevant baseline for that job. [Linux From Scratch](https://linuxfromscratch.org/lfs/) is an even clearer reminder not to award one medal. The work of assembling a system is what a reader came to learn. Marking LFS down because it takes more work to turn it into a typical desktop is like marking a driving lesson down because it takes longer than a taxi.
## Freshness: useful data with the wrong name for half the arguments

[Repology’s repository statistics](https://repology.org/repositories/statistics) give a real, if narrow, public observation. On 20 December 2026 (Melbourne time) its **Newest** column showed:

| Indexed repository | Approx. projects tracked | Approx. projects marked newest | Repology’s reported newest % |
| --- | ---: | ---: | ---: |
| Arch Linux official | 12k | 9.9k | 85.6% |
| Fedora Rawhide | 23k | 15k | 73.3% |
| Gentoo | 18k | 9.9k | 70.8% |
| Debian 13 | 38k | 12k | 38.5% |

These are the site’s rounded project counts and its published percentage, **not** my division of the two count columns. Repology explains that projects can have multiple statuses and percentages are calculated differently. Its reports change as repositories and its ingestion change. This snapshot compares indexes, not a random sample of installed machines or elapsed time between releases. The rows have different qualifying sets: Debian 13 covering a project Arch does not have is neither a freshness win nor a loss on an identical workload. Rawhide is a development branch; Debian 13 is a stable release. Their difference is interesting precisely because they are maintaining different promises.

Breadth is also real but easy to misname. The same snapshot showed roughly **121,000 indexed projects for nixpkgs unstable** and **103,000 for the AUR**. These are not counts of equally supported, immediately installable desktop applications. The AUR is community-submitted packaging; nixpkgs unstable is a different kind of collection, with varying package support and platform availability. Neither figure answers whether the exact application you want works on your architecture, whether it has the right features, or who responds when it breaks.

A fair freshness comparison would first publish a common list, say 60 independently selected projects across the browser, graphics, desktop, build tools and server services. Match source projects, not binary package names. Observe the lag from a defined stable upstream release to an installable supported package on a defined architecture. Report the median and upper tail of lag; separately report packages that were missing, intentionally held, or still pending when observation ended. If a particular branch is a development snapshot, label it and report it separately. It is quite possible for one system to cover more of that list while another updates the shared subset faster.

## Five dimensions that usually get left out

### 1. Reversibility has a boundary

A rollback is a claim about state. To compare mechanisms, ask what state is inside the boundary: the package database, the kernel and bootloader, the configuration, the home directory, a database schema, a file on a network share. Tumbleweed’s filesystem rollback and NixOS’s system generations approach different kinds of change. Distributions without either on a given install are not unable to recover; a well-tested image restore can be a better guarantee than an untested snapshot. But somebody has to build and exercise that recovery path.

The revealing test is not “can I select the previous boot entry?” It is “can the user continue the interrupted job, with their recent work intact?” Run it with a failed boot and a later failure in an application that migrated its own state. Record downtime, manual steps and what the rollback intentionally did not restore.

### 2. Package access has a trust and compatibility cost

Compatibility is not a count; it is a dependency on particular contracts. Can a supplied binary find its dynamic loader? Does a plug-in target the installed version? Is the kernel module rebuilt after upgrades? Can an application use the hardware and file access it needs from its packaging sandbox? A distribution package, a vendor bundle, a community recipe and a container can all solve the same immediate installation problem while assigning updates and accountability to different people.

Write down where each required application actually comes from, including build variants and unofficial repositories. Test the expected upgrade path, not just whether a first launch works. For a versioned vendor application with a narrow support matrix, one documented vendor-supported configuration is a better answer than fifty possible workarounds. For reproducible builds or under-the-hood experimentation, being able to inspect or change a recipe may be worth more.

### 3. Architecture breadth is not hardware support

Arch’s official x86-64 focus, Gentoo’s profile and keyword model, and the architecture sets attached to [Debian releases](https://www.debian.org/releases/) invite a comparison along at least three axes: can the project build for the CPU, does it provide a maintained installation path for the target, and do the packages and devices you need actually work there? Community ports are worth acknowledging, but list them separately from the supported release you are evaluating.

Compare a workstation with an awkward graphics and suspend combination and a small ARM board with unusual boot or firmware requirements. A VM is a good control for software upgrade tests and a bad proxy for both of those machines. Even “supports ARM” is too coarse when a particular board needs its own boot and kernel story.

### 4. Conservative versions and timely security fixes can coexist

A conservative release reduces a kind of change: shifting interfaces, behaviours and integration surfaces during a release’s life. It does not remove security work. [Debian’s security FAQ](https://www.debian.org/security/faq) explains why a fix can be backported into an older packaged version and why an upstream version comparison can misidentify it as vulnerable. Conversely, tracking new releases is not a guarantee that a fixed build for your architecture has reached the channel you run.

For a public comparison choose a fixed group of advisories affecting the same installed software, record which branches and architectures are actually affected, then measure the time from disclosure to installable fix and from installable fix to patched test machine. Account for exclusions, fixed-by-backport versions and cases still unfixed at the end of observation. For private evidence, a maintainer or organisation could report deploy delays in aggregate with permission; absent that evidence, label deployment time unknown rather than borrowing certainty from public advisory dates.

### 5. Documentation can outlive a distribution choice

ArchWiki documentation can be useful even to someone who never chooses Arch. The idea behind a systemd unit or a display session may transfer; package names, paths and service defaults often do not. NixOS documentation can make a configuration repeatable across NixOS machines without making its module mechanism applicable to another distribution. Generic “documentation quality” scores conceal that distinction.

Test transfer directly. Give someone a task they have not done before, record whether the project guide helps them correctly explain what changed, and ask them to perform the equivalent setup elsewhere. Measure time to a working result, wrong turns, and whether the person can troubleshoot the next failure without copying the original instructions line for line. This separates the manual that helps you today from the manual that makes you better next time.

## A reliability test someone could actually run

Do not start by scraping issue counts and calling that reliability. A hundred bug reports could be a hundred missed regressions, two popular bugs with fifty duplicates each, or the result of a community unusually good at getting problems triaged in public. Distribution trackers also differ in jurisdiction: one sends driver problems upstream, another records them locally; one closes stale reports, another leaves them visible. There is no common denominator in the raw totals. A public tracker is useful for finding failure modes and tracing fixes, not inferring how often failures reach users.

Here is the protocol I would publish before starting:

1. **Fix the comparison.** Name ISO/image hashes, repository branches, architectures, actual hardware and VM configuration. Use the project’s documented defaults for the primary comparison, including supported rollback where it is normally configured. Test optional configurations in a separate arm. Keep a VM baseline for reproducible software failures, and matched physical runs for suspend, Wi-Fi, display and peripherals. Avoid measuring unofficial third-party drivers under the same label as the default install.
2. **Fix the tasks.** Run for **90 days**. On every machine, use defined workstation and service tasks: boot and sign in, suspend and resume, open a browser workload, build the same Go or C project, bring up a local service, and recover it after a restart. Set a repeatable update schedule and a separate emergency security-update rule. Record the actual packages changed as well as the number of transactions; one Tumbleweed batch is not the same exposure as one single-package update. Treat missing functionality at setup as its own result.
3. **Define an incident before classifying one.** Distinguish a recoverable update failure, a visible workload regression, an interrupted boot and data loss. Track one causal event rather than multiplying it by the number of logs or online reports. Publish counts per machine-day and per 100 attempted update transactions, alongside the package-change totals. Count time spent reading instructions and initiating recovery separately from unattended download or build time. Record downtime and recovery success, not just whether a rollback command returned zero.
4. **Test two kinds of failure separately.** Report natural incidents as observations. Use documented, reversible fault injection in disposable environments to compare recovery from a bad configuration, a kernel that will not boot and a service-state migration. Never include injected failures in the observed incident rate. For each recovery record the start state, the exact command sequence, which checks pass afterward and which mutable data survived.
5. **Publish the denominator and uncertainty.** Fix the measurement window, exclusion rules, failure classes, retry policy and reporting form in advance. Keep dated repository exports, logs and machine profiles alongside a small reproducible harness. Show counts, rates and uncertainty intervals, preferably accounting for the clustering of repeated observations on the same machine. Show timeouts and unresolved incidents rather than silently dropping them. A short run with no failure on one model is an upper bound on what that experiment detected, not proof of universal stability.

That would produce several comparisons, not one banner chart. A distribution could show more small interventions and less downtime; another might have a quieter ordinary week but take two hours to restore after a failure. The tails matter. A split by task can tell us whether the difference came from laptop hardware, the package release process, or the way recovery was set up.

## What I would change my mind about

The public record supports the existence of a tested batch pipeline in openSUSE, Nix generations, Gentoo’s selectable features, Debian backports and the division between Arch’s official repositories and the AUR. It does not yet support the comparative claims people like to attach to those facts. “Tumbleweed strands fewer users,” “Arch experts waste less time,” and “NixOS is easier to maintain after six months” are testable ideas if the workload, population and failure criteria are supplied. None is established by this essay.

I would welcome disagreement in a useful form: name the branch, task and setup; state what would count as success; attach primary documentation or reproducible evidence; say which conclusion you think it changes. A maintainer’s description of a release gate is strong evidence about the gate. A well-recorded failure is strong evidence that a particular configuration can fail. Neither is an estimate of population frequency. Independent replications and an explicit account of remaining dissent are a better basis for saying there is consensus than any tally of forum posts.

The distribution I would choose is the one whose remaining work I actually want to own. That may be the work of learning how the system fits together, choosing the dependency graph, or turning a fleet into reviewable configuration. If it is none of those, I would put a high price on things staying usable and a still higher price on how quickly I can get back to work when they do not. That is not a wish for a perfect distribution. It is a way of noticing which bargains are good before the bill arrives.

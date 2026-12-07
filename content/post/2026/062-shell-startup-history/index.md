---
title: "How Shell Startup Files Evolved Across Versions"
date: 2026-12-07T11:04:00+11:00
draft: false
tags: ["linux", "shell", "bash", "zsh", "fish", "history"]
categories: ["tools"]
author: "Arran Ubels"
---
<!-- cspell:words bashrc ZDOTDIR zshenv confdirs sysconf XDG -->
The [main startup diagram](../061-shell-startup-files/) describes selected
modern versions. Here the comparison is by release, rather than distribution.
A feature being present in two manuals is evidence for those versions, not
proof that every intermediate release behaved identically.

## Documented version checkpoints

| Shell and version | Documented behaviour or change | Evidence |
| --- | --- | --- |
| Bash 2.05a (2001) | Login profiles, interactive .bashrc, non-interactive BASH_ENV and remote-daemon handling already documented. | [Archived GNU manual](https://ftp.gnu.org/pub/old-gnu/Manuals/bash-2.05a/html_node/bashref_63.html) |
| Bash 3.2 / 4.x | Important historical comparison points; exact source-level differences not yet established here. | [GNU source archive](https://ftp.gnu.org/pub/gnu/bash/) |
| Bash 5.2 / 5.3 | Same core login-file precedence and interactive/non-interactive distinction in the modern reference. | [GNU manual](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html) |
| Zsh 3.x / 4.x | Historical comparison targets; exact release boundaries need archived manual or source verification. | [Zsh archive](https://www.zsh.org/pub/) |
| Zsh 5.9 | System then user files in zshenv, zprofile, zshrc and zlogin phases; user then system logout. | [Zsh files manual](https://zsh.sourceforge.io/Doc/Release/Files.html) |
| dash 0.5.12 | Login profiles; interactive ENV. Earlier versions and other sh implementations are separate comparison targets. | [dash manual](https://manpages.debian.org/bookworm/dash/dash.1.en.html) |
| Fish 2.3 (2016) | Vendor functions and configuration snippets introduced. | [2.3 manual](https://fishshell.com/docs/2.3/index.html) |
| Fish 2.7 | Shipped config, system config, snippets, user config. | [2.7 manual](https://fishshell.com/docs/2.7/index.html#initialization-files) |
| Fish 3.1 | Snippets precede system config in the documented sequence, unlike 2.7. This comparison does not establish the exact first changed release. | [3.1 manual](https://fishshell.com/docs/3.1/index.html) |
| Fish 3.3 | No-config option documented in the release history, disabling ordinary startup configuration. | [Release notes](https://fishshell.com/docs/4.0/relnotes.html) |
| Fish 4.0 | Snippets, system config, user config; XDG vendor paths and natural sorting. | [4.0 manual](https://fishshell.com/docs/4.0/language.html#configuration-files) |

## An example of an actual ordering change

[![Fish 2.7 and 4.0 configuration ordering](fish-history.png)](fish-history.svg)

[Editable D2 source](fish-history.d2)

The system configuration moved relative to the snippets. In both examples
the user's main configuration runs after snippets. The diagram compares
documented configuration ordering; it does not claim the implementation
of Fish's own bootstrap is identical.

## What still needs testing

For every historical comparison, record the exact shell version, source
tag and build flags. Test all four login/interactive combinations, explicit
options, invocation under another name, remote execution, and shutdown.
Capture the actual files opened and sourced, not just the names listed by a
manual. In particular, older Bash and Zsh releases require their own source
and runtime checks before drawing a complete major-version timeline.

[Distribution differences](../063-shell-startup-distributions/) are a
separate axis: packaging can change startup even without a shell upgrade.

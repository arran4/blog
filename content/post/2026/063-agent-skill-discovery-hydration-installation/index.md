---
title: "Agent Skills in CLI Tools: Discovery, Hydration and Installation"
date: 2026-12-12T13:30:00+11:00
draft: false
guidance: ["coding-standards"]
tags: ["ai-agents", "agent-skills", "cli", "go", "coding-standards"]
categories: ["Software Development", "LLM Instructions"]
author: "Arran Ubels"
---

<!-- cspell:words gosubc rntocase XDG -->

A CLI can ship instructions for coding agents alongside its normal user documentation. I want the instructions to be easy to discover, versioned with the tool, and usable without having to install the CLI first. I also want the installation commands to feel familiar across my repositories, rather than requiring an agent to learn a new convention for each tool.

This article is a suggested standard for my projects. It reflects the existing skill commands in [Go Subcommand](https://github.com/arran4/go-subcommand), [rntocase](https://github.com/arran4/rntocase) and [G2](https://github.com/arran4/g2). Their current implementations are not identical: in particular, scope defaults and installation safety differ. The common command vocabulary is a useful starting point, not proof that the implementation is already shared or complete.

## One canonical skill

Keep the skill in an ordinary, publicly readable location such as `skills/<name>/SKILL.md`. Follow the [Agent Skills specification](https://agentskills.io/specification) for the name, description and directory structure. Link the file from the README and user documentation. An agent should be able to read it before downloading a binary, running an installer or changing a checkout.

The skill describes using the tool. Repository contributor instructions, such as AGENTS.md, describe developing the tool itself. They can link to each other, but are not interchangeable.

Embed the canonical content when it is useful to distribute the skill with the executable. Do not maintain a second copy of the instructions in Go strings, generated CLI help or a separate documentation page. Keep the skill concise and link to detailed configuration and examples.

## Discovery, hydration and installation

| Operation | Suggested command | Contract |
| --- | --- | --- |
| Discover | `tool skill` or `tool skill --help` | Explain the available skill operations without changing files |
| Export | `tool hydrate skill` | Emit the canonical bundled content, normally to stdout |
| Export to a directory | `tool hydrate skill --output DIR` | Create a new, explicitly selected directory containing the skill |
| Install | `tool skill install` | Place the bundled skill in a selected agent's skill location |
| Inspect / list | `tool skill inspect`, `tool skill list` | Report the installed skill, source and location |
| Update / remove | `tool skill update`, `tool skill remove` | Manage an explicitly selected installed skill, where supported |

Installing a skill is a form of hydration, but the context differs. A hydration command produces content at a location chosen by the caller. An installation command selects a conventional destination for an agent and scope. It may also need to record ownership and revision metadata for future updates. Keeping those interfaces distinct avoids a command that unexpectedly modifies the user's environment when they only wanted to inspect or export instructions.

Prefer project scope for a new tool unless there is a documented established convention to retain. Make user scope explicit. Reuse the existing `--scope` and `--agent` vocabulary, where supported, rather than inventing flags or paths for each CLI. Resolve agent directories using a reviewed shared implementation and current agent documentation; do not assume every agent supports the same directories. Do not silently install into every agent's configuration.

## A concrete case: Pull Packager

[Pull Packager](https://github.com/arran4/pull-packager) distributes packaging definitions from application releases to independent package repositories. It already has a hydration command for configurations, package templates and complete receiver repositories. The [canonical skill](https://github.com/arran4/pull-packager/blob/main/skills/pull-packager/SKILL.md) is independently discoverable.

The intended command interface (tracked by [issue #62](https://github.com/arran4/pull-packager/issues/62) and [PR #147](https://github.com/arran4/pull-packager/pull/147)) keeps the existing hydration pattern, with a small discovery workaround:

~~~text
$ pull-packager skill
Please use `pull-packager hydrate skill`
~~~

The bare command is a pointer, not another implementation of export. Normal help should also expose any supported installation subcommands. The proposed export and install commands are:

~~~sh
pull-packager hydrate skill
pull-packager hydrate skill --output ./pull-packager-skill
pull-packager skill install --scope project
~~~

These examples describe the intended CLI while the implementation is under development; consult the released tool's help for what is actually available. Export and installation must use the same bundled content. If the existing shared installer cannot safely install embedded content, implement the missing reusable capability separately rather than copying a complete skill manager into this application.

## Reasonable defaults, safe boundaries

Assume a normal local checkout, an explicitly selected installation scope, and a trusted bundled skill. Do not add a remote repository downloader, discovery service, universal agent manager, or recovery framework simply to install one embedded document. Let the ordinary filesystem operations report ordinary errors. Reuse existing hydration and filesystem helpers.

Installation must be deliberate. Do not execute skill contents, overwrite an unrelated skill, silently update local edits or follow paths out of the selected installation directory. A new directory is a reasonable default for export. Updates and removal should require identifiable ownership, and only be implemented if those operations have a real use case and a safe implementation. Unknown ownership can be a clear error rather than another automatic recovery path.

Use the least complex implementation that satisfies the actual contract. Avoid temporary variables that only rename a value used once, nested conditionals that can be expressed clearly as guard clauses, and elaborate abstractions for a single operation. A variable that names a meaningful concept or prevents duplicate work is valuable; shortening code is not the same as making it clearer.

## Implementation and verification

Where Go Subcommand generates the CLI, define the commands and help in the source annotations and regenerate the output using the project's pinned tooling. Do not maintain a parallel hand-written dispatcher. Prefer ordinary small functions and existing helpers. Pass IO and filesystem dependencies into the logic that needs them, but do not invent abstractions for facilities already provided by the standard library.

Verify the public skill is valid and linked, export matches the canonical bytes, discovery does not write files, and explicit installation resolves the intended agent and scope without overwriting unrelated data. Use temporary directories or injected filesystem boundaries instead of real user homes in tests. Test the CLI through its public interface, including generated help; readable scenario fixtures are preferable to large repetitive setup blocks.

For related guidance see [Suggested Coding Standards for My Repositories and Coding Agents](/blog/post/2026/055-suggested-coding-standards-for-repositories-and-agents/), [Process state, time and standard IO as dependencies](/blog/post/2026/053-go-tests-treat-process-state-time-and-standard-io-as-dependencies/) and [Document decisions without duplicating code](/blog/post/2026/057-document-decisions-without-duplicating-code/).

The goal is not to make every CLI a general skill manager. It is to make the skill easy to discover and distribute, and to make explicit installation predictable across the tools that support it.

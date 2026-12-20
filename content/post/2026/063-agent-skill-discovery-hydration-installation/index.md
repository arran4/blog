---
title: "Distributing Agent Skills: Discovery, Hydration and Installation"
date: 2026-12-12T13:30:00+11:00
draft: false
guidance: ["coding-standards"]
tags: ["ai-agents", "agent-skills", "cli", "coding-standards"]
categories: ["Software Development", "LLM Instructions"]
author: "Arran Ubels"
discussion: "https://github.com/arran4/blog/discussions/323"
---


A software project can distribute an agent skill alongside its ordinary documentation. The skill gives an agent the context needed to use the software correctly: its purpose, common workflows, important constraints and links to more detailed information. It should be possible to discover and read that skill without first installing or executing the software.

The following is a suggested convention for applications, libraries and command-line tools, independent of their implementation language, build system and hosting provider. It is not a requirement that every project implement a complete skill manager.

## Canonical content and discovery

Keep each skill in a directory containing a `SKILL.md` file, following the [Agent Skills specification](https://agentskills.io/specification). For example:

~~~text
README.md
skills/
  example-tool/
    SKILL.md
    references/
      configuration.md
~~~

A single-skill repository can instead place `SKILL.md` at its root. The skill's name and description belong in its front matter; keep the main instructions concise and put supporting material in relative references where useful.

Link to the canonical file from the README and user documentation. Expose the same content in release artifacts when appropriate. Do not make an executable, an installer or a particular agent the only means of obtaining the instructions. Public projects should offer a publicly readable source; private projects can use their normal authorised distribution channel.

A skill is distinct from repository-wide contributor instructions such as `AGENTS.md`. The former can describe using a product in another project; the latter describes working on the repository itself. They may share references without duplicating their contents.

## Separate content distribution from installation

There are three different operations:

| Operation | Purpose | Side effects |
| --- | --- | --- |
| Discovery | Find available skills and learn how to obtain them | None |
| Hydration or export | Materialise a skill from the canonical source at a caller-selected destination | Stdout or explicitly selected output files |
| Installation | Place a skill in a location recognised by a selected agent | Files in the selected installation scope |

Installation is a specialised form of hydration. It adds a destination convention, a scope and potentially lifecycle metadata. A caller exporting a skill should not implicitly install it into an agent configuration directory.

These distinctions apply equally to a packaged executable, a library, a web application or a standalone skill repository. Projects without a CLI can expose the same operations through documentation, downloadable files or an existing skill manager instead.

## Suggested command-line convention

For a tool that ships its own skills, use a consistent vocabulary. The executable name `example-tool` in these examples is a placeholder.

| Command | Contract |
| --- | --- |
| `example-tool skill` | Discover available operations without changing files |
| `example-tool skill --help` | Describe supported commands and options |
| `example-tool hydrate skill` | Export the bundled skill to stdout where a single file is sufficient |
| `example-tool hydrate skill --output DIR` | Export the complete skill directory to a caller-selected location |
| `example-tool skill install` | Explicitly install the bundled skill |
| `example-tool skill list` | List installed or available skills, with the distinction documented |
| `example-tool skill inspect NAME` | Report the selected skill's location, source and metadata |
| `example-tool skill update NAME` | Update a managed skill, if supported |
| `example-tool skill remove NAME` | Remove a managed skill, if supported |

Only advertise operations the tool implements. For multiple bundled skills, support an explicit name or a documented default; do not select an arbitrary skill or install all of them silently. If a skill has supporting files, stdout can expose its entry document, but directory export must preserve the complete relative layout.

For applications that already have a general-purpose hydration namespace, keep export there rather than adding another implementation under `skill`. The bare discovery command can simply point to it:

~~~text
$ example-tool skill
Please use `example-tool hydrate skill`
~~~

This is a lightweight compatibility or discovery convention, not a second exporter. If installation subcommands are available, normal help must also advertise them. In an application without a hydration namespace, a command such as `skill export` is an equally reasonable interface.

## Installation scope and agent selection

An explicit installation command can use a predictable interface:

~~~sh
example-tool skill install
example-tool skill install --scope project --agent codex
example-tool skill install --scope user --agent claude
~~~

Use project scope by default for new tools unless their established convention requires otherwise. Document whether this means the current working directory or a discovered project root. User scope should be an explicit choice because it affects more than the current project.

Support the same `--scope` and `--agent` vocabulary across tools where possible. Resolve the destination according to the chosen agent's documented conventions. A common destination is useful when the selected agents actually recognise it; do not assume all agents share a directory or silently install into every known location. An unknown agent or scope should be a clear error.

Report the destination after a successful installation. Installation of bundled content should work offline. An installer that fetches external sources is a different capability: make the source explicit, preserve provenance where appropriate and do not execute the downloaded instructions.

## Bundled skills versus general skill managers

An application that distributes one bundled skill generally needs only discovery, export and installation. A general skill manager may need multiple sources, revisions, ownership metadata, inspection, updates and removal.

Keep those responsibilities separate. A shared installer can accept the canonical content, the destination scope and the agent selection, then return the installed path. It should not need to know how the application builds, generates help, packages releases or retrieves its own documentation.

Use an existing shared implementation if it satisfies the contract. If it does not, extend that implementation with the missing reusable capability where practical. A small create-only installer is a reasonable interim solution; copying an entire remote-source and lifecycle manager into each application is not.

## Defaults and safety

Assume an ordinary trusted local workspace and trusted bundled content. Reuse existing output helpers and standard filesystem operations. A failed operation can report the error rather than introducing an elaborate recovery system.

Protect the actual boundaries: explicit scope, valid skill identity, containment within the destination, preservation of existing files and no execution during installation. Reject an existing destination by default. If a tool supports replacement, update or removal, make the operation explicit and ensure it cannot silently discard unrelated content or local changes. Record source and revision information when necessary for that lifecycle.

Do not silently install globally as a side effect of exporting, invoking help, installing the application itself or upgrading its binary. Avoid duplicating a skill across generated files or maintaining separate versions of the instructions for each agent.

## Verification

Test the behaviour rather than the implementation details:

- The canonical skill is valid and discoverable without running the tool.
- Export and installation preserve the canonical content and supporting file layout.
- Help and discovery do not modify the filesystem.
- Installation respects the chosen scope and agent, reports the destination and preserves existing content.
- Invalid selections fail before writing unrelated files.

Use temporary project and home directories in tests rather than the actual user's environment. If the CLI is generated, regenerate from the command definitions and verify that the committed generated output is current. Use the same test conventions as the rest of the project.

The goal is not to make every application into a general skill manager. It is to make skill discovery, distribution and explicit installation predictable, while keeping each application's implementation proportionate to its needs.

See also [Suggested Coding Standards for My Repositories and Coding Agents](/blog/post/2026/055-suggested-coding-standards-for-repositories-and-agents/) and [Document decisions without duplicating code](/blog/post/2026/057-document-decisions-without-duplicating-code/).

---
title: "Which Shell Startup Files Are Read? sh, Bash, Zsh and Fish"
date: 2026-12-06T13:55:00+11:00
draft: false
tags: ["linux", "unix", "shell", "bash", "zsh", "fish", "dotfiles"]
categories: ["tools"]
author: "Arran Ubels"
---
<!-- cspell:words bashrc bashenv bashprofile zshenv zprofile zshrc zlogin zlogout ZDOTDIR dash argv Zsh zsh rsh sshd rcfile POSIX SemVer fishrc confdirs sysconf config PTY basename basenames ZDOTDIR noprofile norc readlink rsvg -->
A shell being a login shell and a shell being interactive are two independent
properties. A terminal, an SSH command and a script can therefore read different
configuration files even when all four use the same executable.

The diagram below compares the normal startup and shutdown behaviour of four
shell families. It is deliberately drawn with labelled decisions rather than
coloured paths, and repeats decisions where doing so avoids ambiguous routing.

[![Shell startup and shutdown decisions for sh, Bash, Zsh and Fish](startup.png)](startup.svg)

[Open the full SVG](startup.svg) · [Editable D2 source](startup.d2)

Circles are shell entry points, diamonds are decisions, rectangles are actions
and double circles are final exit states. File actions mean to source the file
if it exists, is readable, and is permitted by the applicable options. The
diagram is about automatic loading, not files explicitly sourced by other
configuration files. It assumes ordinary invocation, default startup options
and matching real/effective user and group IDs.

> **What is a login or interactive shell?** These are independent flags, not
> mutually exclusive shell types. Login is usually requested through a leading
> dash in the executable's argument zero or a login option. Interactive mode
> can be forced with an option or inferred from the input and terminal.
> [See how Bash determines these flags](#how-the-shell-determines-its-mode).
>
> **Distribution differences:** D1–D5 mark places where packaging or system
> configuration changes the effective behaviour.
> [Distribution-specific diagrams and examples](../063-shell-startup-distributions/).
> [Historical version comparison](../062-shell-startup-history/).

## Version and implementation boundaries

| Shell or implementation | Reference versions | Scope |
| --- | --- | --- |
| `sh` | dash 0.5.12; Bash 5.2/5.3 invoked as `sh` | Common login/profile and interactive ENV behaviour |
| Bash | GNU Bash 5.2 and 5.3 | Native invocation, including the remote-command exception |
| Zsh | Zsh 5.9 and 5.9.2 | Native invocation, normal RCS and GLOBAL_RCS settings |
| Fish | Fish 4.0 | Default configuration, including snippets and the no-config option |

These versions identify the documented behaviour rather than a claim that all
releases, builds and distributions have been experimentally tested. Older
Bash (including the 3.2 supplied on some macOS systems), other implementations
of `sh`, and Zsh's sh/ksh emulation need separate verification. POSIX
does not prescribe all of the login-profile conventions used by implementations.
In particular, `/bin/sh` is not a promise that the executable is dash or Bash.

## Four ordinary startup cases

Each cell lists the default order. The shell skips unavailable files. A
distribution or user startup file can explicitly source additional files.

| Invocation | dash / Bash as sh | Bash | Zsh | Fish 4.0 |
| --- | --- | --- | --- | --- |
| Interactive login | /etc/profile, ~/.profile, ENV | /etc/profile, first readable Bash login file | zshenv, zprofile, zshrc, zlogin | Snippets, system config, user config |
| Non-interactive login | /etc/profile, ~/.profile | /etc/profile, first readable Bash login file, BASH_ENV | zshenv, zprofile, zlogin | Same |
| Interactive non-login | ENV | system bashrc if configured, ~/.bashrc | zshenv, zshrc | Same |
| Non-interactive non-login | No automatic user startup file | BASH_ENV, except special remote-command path | zshenv | Same |

Zsh names in the table refer to the system file followed by its user
counterpart. Bash's login-file search is ordered: ~/.bash_profile,
~/.bash_login, ~/.profile. Only the first readable one is loaded automatically.
An ordinary interactive Bash login does not automatically load ~/.bashrc;
a login file often sources it explicitly. Bash's system bashrc and logout
file are build/distribution choices, not universal paths.

For Bash's special non-interactive remote-command route, the shell detects
certain remote invocations and sources ~/.bashrc instead of the ordinary
BASH_ENV path. The exact detection depends on build and invocation; SSH
alone is not sufficient to classify every shell as taking this route.
The exception does not apply when Bash is invoked as sh.

Bash invoked as sh enters POSIX mode after its startup files. Bash explicitly
started with `--posix` has different startup rules and is outside the native
Bash panel. Options such as `--noprofile`, `--norc`, `--rcfile` and privileged
execution can change the paths.

## Fish

Fish normally reads its configuration for login and non-login, interactive
and non-interactive invocations alike. In the 4.0 reference, user, system
and vendor snippets are considered together; the first matching basename
wins, and selected files execute in natural filename order. Then the system
config.fish and the user config.fish run, in that order. The user config
directory defaults to ~/.config/fish; the system directory typically is
/etc/fish. Built-in initialization and function autoloading are separate
from the user/system configuration sequence shown here.

Use `status is-login` and `status is-interactive` inside configuration
files to conditionally execute commands. The `--no-config` option skips
the ordinary system/user configuration and snippets. Fish does not have
a dedicated login logout file equivalent to .bash_logout; an already
loaded function can subscribe to the fish_exit event.

## Zsh and logout

Zsh reads its system zshenv even with `-f`. Subsequent files depend on RCS
and GLOBAL_RCS, which startup files may themselves change. User files are
under ZDOTDIR (HOME if unset); system file locations depend on the build,
for example /etc/zsh/zshrc rather than /etc/zshrc.

Bash reads its logout file on interactive login exit, or when a non-interactive
login shell runs the exit builtin. Zsh reads the user logout file before the
system logout file on normal login-shell exit, but not when replaced using
exec. The running shell is an action, not the final terminator.

## How the shell determines its mode

This independent diagram explains Bash's two invocation flags. It is not
a prefix that must be followed inside every startup-file path.

[![Bash login and interactive invocation classification](invocation.png)](invocation.svg)

[Editable invocation D2 source](invocation.d2)

Bash's login flag is true if its initial argument zero begins with a dash
or the login option is supplied. Interactive mode is true if forced with
-i, or if no -c command is supplied, there is no script operand (or -s
requests standard input), and both standard input and standard error are
terminals. These are independent tests.

Do not apply the Bash terminal test to every other shell. Dash's manual
uses a standard-input terminal test when no script/command is provided;
Zsh and Fish expose their own options and internal status tests. A PTY
allocated by SSH does not override a shell's -c command semantics.

## Inspect your actual environment

```sh
readlink -f /bin/sh
bash --version
zsh --version
fish --version
printf 'argv0=%s flags=%s\n' "$0" "$-"
```

In Bash, `shopt -q login_shell` checks the login flag; in Zsh,
`[[ -o login ]]` does the equivalent. The presence of `i` in `$-`
indicates an interactive shell in POSIX-style shells. In Fish use
`status is-login` and `status is-interactive` instead. Do not infer login status merely from
whether you have a terminal or an SSH connection.

## References

- [Fish 4.0: Configuration files](https://fishshell.com/docs/4.0/language.html#configuration-files)
- [Fish 4.0: Invocation](https://fishshell.com/docs/4.0/cmds/fish.html)
- [GNU Bash: Invoking Bash](https://www.gnu.org/software/bash/manual/html_node/Invoking-Bash.html)
- [GNU Bash: Bash Startup Files](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html)
- [Bash 5.1 manual, Debian source package](https://sources.debian.org/data/main/b/bash/5.1-2%2Bdeb11u1/doc/bashref.html) (older 5.1 reference for comparison)
- [dash 0.5.12 manual](https://manpages.debian.org/bookworm/dash/dash.1.en.html)
- [Zsh: Startup/Shutdown Files](https://zsh.sourceforge.io/Doc/Release/Files.html)

To regenerate the diagram with D2 v0.10.1:

```sh
d2 --layout=elk startup.d2 startup.svg
rsvg-convert --keep-aspect-ratio --width 6000 --height 6000 startup.svg > startup.png
```

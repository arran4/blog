---
title: "From Login to Desktop: Shell and Graphical Session Startup Files"
date: 2026-12-06T13:55:00+11:00
draft: false
tags: ["linux", "unix", "shell", "bash", "zsh", "fish", "dotfiles", "x11", "wayland"]
categories: ["tools"]
author: "Arran Ubels"
---
<!-- cspell:words bashrc bashenv bashprofile zshenv zprofile zshrc zlogin zlogout ZDOTDIR dash argv Zsh zsh rsh sshd rcfile POSIX SemVer fishrc confdirs sysconf config PTY basename basenames ZDOTDIR noprofile norc readlink rsvg getty sshd xinit xinitrc xserverrc Xsession xsessionrc xsession xsessions Xresources xwayland Xwayland Wayland SDDM GDM LightDM XDM PAM pam_systemd pam_env loginctl autostart freedesktop hyprland Hyprland compositor mksh mkshrc kshrc tcsh tcshrc cshrc cshdirs csh posh oksh yash Nushell Elvish Xonsh PowerShell OpenRC baselayout envd skel GLOBSORT p20 Portage gentoo prefixify equery confdirs sysconf XDG argv ZDOTDIR noprofile norc readlink rsvg noninteractive symlink TTY PTY startx -->
A login can start a command interpreter, a remote command, an X11 desktop
or a Wayland session. Those are related but different startup paths. This
article maps the common Linux entry points first, then expands the
configuration files used by each shell, graphical launcher and distribution.

## The overall session startup map

[![Console, SSH, graphical login and existing process startup paths](session-overview.png)](session-overview.svg)

[Editable D2 source](session-overview.d2)

> **Three independent questions**
>
> - **Login shell?** An invocation property of a command interpreter, not a
>   synonym for an authenticated user session.
> - **Interactive shell?** Whether the interpreter expects interactive input
>   according to its own flags and terminal tests.
> - **Graphical session?** Whether the user session contains a graphical
>   environment, such as X11 or Wayland. A shell in a terminal inside that
>   environment can be interactive and non-login; a session wrapper can
>   instead be a non-interactive login shell. A GUI can run without a login
>   shell at all.

The common authentication box represents the login service's own account
and session setup, not a single shared process. PAM is used where configured;
console, SSH and display-manager policies may differ. Existing processes
can create child processes without a new login or authentication. A desktop
application need not start any shell. The launch path is distinct from
environment inheritance and from the independent shell classification.

On a typical Linux machine getty and login launch the account shell; SSH
may request that shell or execute a command using it. A graphical display
manager opens a session and launches a selected desktop entry. Subsystems,
containers, service managers and direct program execution can bypass the
ordinary shell path.

## Shell startup and shutdown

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

> [How Bash determines its flags](#how-the-shell-determines-its-mode).
>
> **Distribution differences:** D1–D5 mark possible packaging changes; D6–D8
> mark graphical-session variation. See [distribution differences](#distribution-specific-differences)
> and [historical evolution](#historical-evolution) below.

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

## Other command interpreters

[![mksh, tcsh and traditional csh startup files](other-shells.png)](other-shells.svg)

[Editable D2 source](other-shells.d2)

| Shell | Ordinary startup behaviour | Coverage |
| --- | --- | --- |
| mksh | Login profiles; interactive ENV or default ~/.mkshrc | Diagram; normal non-privileged build |
| ksh93 | Login profiles; interactive ENV; documented fallback ~/.kshrc when ENV is unset in modern ksh93u+m | Reference; separate from mksh |
| tcsh | System cshrc, optional login files, ~/.tcshrc or fallback ~/.cshrc; login history and directory stack | Diagram; order can vary at build time |
| csh | System cshrc and user .cshrc; login adds system and user login files | Diagram; traditional Debian csh reference |
| BusyBox ash, NetBSD ash | Embedded and BSD sh implementations | Further source/version checks needed; not assumed to match dash |
| FreeBSD sh, yash, posh, oksh | Additional POSIX-style implementations | Further reference candidates |
| Nushell, Elvish, Xonsh | Modern non-POSIX command environments | Further comparison candidates; require separate configuration diagrams |
| PowerShell on Linux | Host-specific profile files, with no-profile option | Further reference candidate, distinct from POSIX shells |

For tcsh, -f bypasses ordinary initialization; saved history and directory
stack behaviour can depend on options. The diagram assumes the usual
compiled order rather than all historical variants. The csh and tcsh
names can refer to the same executable on some systems.

Sources: [mksh](https://manpages.debian.org/trixie/mksh/mksh.1.en.html),
[ksh93](https://dyn.manpages.debian.org/testing/ksh/ksh93.1.en.html),
[tcsh](https://manpages.debian.org/trixie/tcsh/tcsh.1.en.html),
[traditional csh](https://manpages.debian.org/trixie/csh/csh.1.en.html).

## Graphical login: X11 and Wayland

[![X11 startx, X11 display-manager login and Wayland session startup](graphical.png)](graphical.svg)

[Editable D2 source](graphical.d2)

### X11

X11 separates the X server and clients. A display manager (such as SDDM,
GDM, LightDM or XDM) can start a graphical session; alternatively, a
user can start one after console login using startx. These routes may
converge on the same desktop but need not read the same files.

For the normal startx path, explicit client/server arguments take
precedence over default script selection. The user .xinitrc and
.xserverrc are preferred to system defaults when available; common system
locations are /etc/X11/xinit/xinitrc and /etc/X11/xinit/xserverrc.
xinit starts the server before the first client and normally ends the
server when the controlling client terminates. A distribution may make
its system xinitrc invoke an Xsession wrapper. A display manager does
not universally run .xinitrc.

Debian's Xsession provides a concrete example: /etc/X11/Xsession uses
the permitted files in /etc/X11/Xsession.d, loads .xsessionrc when
present, and chooses a session command (including .xsession or .Xsession
when permitted) before launching the controlling process. X resources
may be merged from .Xresources. These are wrapper conventions, not X11
protocol requirements.

### Wayland

A Wayland compositor is also the display server; a session launcher may
start it directly or launch a desktop session that starts it. There is
no universal Wayland equivalent of .xinitrc or .xsession. A display
manager commonly discovers selectable sessions via desktop entries under
/usr/share/wayland-sessions (X11 commonly uses /usr/share/xsessions).
The actual search paths and wrappers are configurable. A console user
can alternatively launch a compositor from an existing shell.

For example, SDDM's upstream Wayland session wrapper has separate
branches for Bash/Zsh, csh/tcsh, Fish and other shells. Its Bash/Zsh
branch invokes the account shell in non-interactive login mode and
replaces it with the session command. The Fish branch explicitly loads
Bourne profiles before invoking Fish as a login command shell. This is
not a Wayland requirement or a guarantee about every SDDM release or
distribution. GNOME's historical Wayland session-start documentation
describes a different approach without the X11 login-shell wrapper.

Plasma, GNOME and standalone compositors such as Sway or Hyprland have
their own configuration and session lifecycle. Xwayland is an X server
for X11 clients within a Wayland session, not an independent graphical
login. The display manager greeter itself may use a different display
protocol from the selected user session.

### Where desktop applications inherit their environment

| Layer | Examples | Scope |
| --- | --- | --- |
| Account / session setup | PAM, pam_env, pam_systemd | Service-specific login environment |
| Shell | /etc/profile, ~/.profile, ~/.bashrc | That shell and exported values inherited by its children |
| Session wrapper | Xsession, SDDM session scripts | Descendants of the wrapper |
| User service manager | environment.d, systemd user units | Services launched by the user manager |
| D-Bus activation | Activation environment | Services started by D-Bus |
| Desktop / compositor | XDG autostart, desktop-specific startup | Session-dependent applications and services |

On systemd systems, environment.d (for example
~/.config/environment.d/*.conf) defines variables exported by the user
service manager, not by every unrelated process. Graphical desktops may
use graphical-session.target and the XDG autostart mechanism. Some
session launchers update the D-Bus and systemd activation environments
when the display is available. Do not assume a terminal export modifies
an already running desktop or service manager, or that a graphical
login reads ~/.profile on every system. OpenRC and other init systems
may use different session mechanisms.

Useful inspection commands (run inside the relevant session):

```sh
printf 'type=%s display=%s wayland=%s\n' \
  "${XDG_SESSION_TYPE-}" "${DISPLAY-}" "${WAYLAND_DISPLAY-}"
loginctl session-status
systemctl --user show-environment
```

The last two require the corresponding session/service manager. The
presence of DISPLAY in a Wayland session can merely indicate Xwayland.

Sources: [startx manual](https://manpages.debian.org/trixie/xinit/startx.1.en.html),
[Debian Xsession manual](https://manpages.debian.org/trixie/x11-common/Xsession.5.en.html),
[SDDM configuration](https://github.com/sddm/sddm/blob/develop/data/man/sddm.conf.rst.in),
[SDDM Xsession](https://github.com/sddm/sddm/blob/develop/data/scripts/Xsession),
[SDDM Wayland wrapper](https://github.com/sddm/sddm/blob/develop/data/scripts/wayland-session),
[GNOME Wayland session history](https://wiki.gnome.org/Initiatives/Wayland/SessionStart),
[pam_systemd](https://www.freedesktop.org/software/systemd/man/latest/pam_systemd.html),
[environment.d](https://www.freedesktop.org/software/systemd/man/latest/environment.d.html),
[systemd special targets](https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html),
[XDG autostart specification](https://specifications.freedesktop.org/autostart/latest/),
[OpenSSH sshd](https://man.openbsd.org/sshd.8).

## Historical evolution

The main diagram describes selected modern versions. Here we compare release-specific behaviour, not packaging. A feature documented in two versions does not prove every intermediate version behaved identically.

### Documented version checkpoints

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

### An example of an actual ordering change

[![Fish 2.7 and 4.0 configuration ordering](fish-history.png)](fish-history.svg)

[Editable D2 source](fish-history.d2)

The system configuration moved relative to the snippets. In both examples
the user's main configuration runs after snippets. The diagram compares
documented configuration ordering; it does not claim the implementation
of Fish's own bootstrap is identical.

### What still needs testing

For every historical comparison, record the exact shell version, source
tag and build flags. Test all four login/interactive combinations, explicit
options, invocation under another name, remote execution, and shutdown.
Capture the actual files opened and sourced, not just the names listed by a
manual. In particular, older Bash and Zsh releases require their own source
and runtime checks before drawing a complete major-version timeline.

[Distribution differences](#distribution-specific-differences) are a
separate axis: packaging can change startup even without a shell upgrade.

## Distribution-specific differences

The generic shell startup diagrams above show
upstream behaviour. Distribution packages can compile additional startup
paths into the shell, install startup scripts that source other scripts,
and provide initial user dotfiles. These are three distinct mechanisms.

### Markers in the generic chart

| Marker | Possible variation | Examples |
| --- | --- | --- |
| D1 | System login script imports | Gentoo /etc/profile.env, /etc/profile.d and Bash's global configuration |
| D2 | Compiled system Bash startup/logout paths | Gentoo /etc/bash/bashrc and /etc/bash/bash_logout; Debian /etc/bash.bashrc |
| D3 | User dotfiles initially copied from a skeleton or manually customised | A user login file may explicitly source ~/.bashrc; not a Bash guarantee |
| D4 | Zsh global file installation directory | Debian uses /etc/zsh/zshenv, /etc/zsh/zprofile, etc. |
| D5 | Fish system and vendor snippet directories | Package build and XDG directory settings determine actual locations |
| D6 | Display-manager session wrapper | SDDM may invoke a login shell or source profiles; other managers differ |
| D7 | Xsession and X11 scripts | Debian Xsession.d, .xsessionrc and user session-selection policy |
| D8 | Desktop environment and service activation | systemd user targets and XDG autostart; OpenRC or other mechanisms differ |

These markers indicate possible variations, not extra unconditional startup
steps. The diagrams below are distribution-specific copies or expansions
of the relevant part of the upstream flow.

### Gentoo: Bash

Reference: Gentoo app-shells/bash 5.3_p20-r1 and the baselayout profile
source inspected on 7 December 2026, normal non-Prefix installation.
Installed configuration can differ because of configuration protection,
package version, Prefix and local modifications.

[![Gentoo Bash startup with system imports expanded](gentoo-bash.png)](gentoo-bash.svg)

[Editable Gentoo Bash D2 source](gentoo-bash.d2)

On a login shell, baselayout's /etc/profile first imports /etc/profile.env
if it exists. It is generated by env-update from /etc/env.d. After setting
defaults, the profile sources readable /etc/profile.d/*.sh files, then
sources /etc/bash/bashrc if BASH_VERSION is non-empty and the file exists.
The latter returns immediately in non-interactive shells. Otherwise it
initialises interactive settings and sources readable .sh or .bash files
under /etc/bash/bashrc.d. Bash then resumes its normal login-file search.

On an ordinary interactive non-login shell, Gentoo's Bash build directly
loads /etc/bash/bashrc (SYS_BASHRC) before ~/.bashrc. The same global file
is used on the Bash remote-command exception path, but its non-interactive
guard returns before executing its snippets. A login user's personal
startup file may also explicitly source ~/.bashrc; that is not automatic.

The ebuild also defines SYS_BASH_LOGOUT as /etc/bash/bash_logout, used
in the normal Bash login logout sequence. In the diagram, the system
profile actions are expanded only once on the login path. The global
Bash configuration actions are repeated on the non-login path to keep
the distinct sources of invocation visible.

#### Source evidence

- [Gentoo Bash ebuild](https://github.com/gentoo/gentoo/blob/master/app-shells/bash/bash-5.3_p20-r1.ebuild):
  blob c4dfda450db6a9c3a715ddd5362dc163cc504803
- [Gentoo baselayout profile](https://github.com/gentoo/baselayout/blob/master/etc/profile):
  blob 98d8b85b22d00af5b706d8f57a41ef0353dc8163
- [Gentoo bashrc-r2](https://github.com/gentoo/gentoo/blob/master/app-shells/bash/files/bashrc-r2):
  blob f084d98ffb0a3609ce889cb9e3110a0860cd2b9f
- [Gentoo bash_logout](https://github.com/gentoo/gentoo/blob/master/app-shells/bash/files/bash_logout)

### Debian and related systems

The [Debian Bash manual](https://manpages.debian.org/stretch/bash-static/bash-static.1.en.html)
documents a system /etc/bash.bashrc before ~/.bashrc on ordinary interactive
non-login startup. Debian's [base-files profile](https://sources.debian.org/src/base-files/8/share/profile/)
also illustrates conditional sourcing of that global file by /etc/profile.
These are version-specific source examples, not a guarantee of every modern
Debian or Ubuntu configuration. Debian's
[Zsh manual](https://manpages.debian.org/experimental/zsh-common/zsh.1.en.html)
shows the /etc/zsh global directory.

Additional distribution charts should be derived from the exact packaged
scripts and build options, not assumed from a distro family name. Fedora,
Arch, Ubuntu, macOS and other Gentoo shell packages remain comparison
targets. This article currently includes a full expanded Gentoo Bash
diagram, not a complete distro-by-shell matrix.

### Graphical sessions on Gentoo

The Gentoo Bash chart remains an expansion of shell startup only. For a
Gentoo graphical login, also inspect the installed display manager
package and its session wrapper, the selected session desktop entry,
the PAM policy and the desktop/compositor's own configuration. On
Gentoo, both OpenRC and systemd installations are possible; the generic
graphical diagram's D6–D8 markers identify these independently variable
layers. A source-verified Gentoo-specific graphical chart is future
work; the upstream SDDM example above is not labelled as a verified
Gentoo package implementation.

### Verify installed files

```sh
cat /etc/os-release
readlink -f /bin/sh
bash --version
ls -l /etc/profile /etc/profile.env /etc/bash/bashrc
ls -l /etc/profile.d /etc/bash/bashrc.d
```

On Gentoo use Portage package ownership tools (such as equery belongs
when installed) and compare against the installed ebuild and configuration.
A startup trace is valuable, but opening a login shell can execute local
scripts, so inspect unknown scripts before tracing.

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

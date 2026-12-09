---
title: "From Login to Desktop: Shell and Graphical Session Startup Files"
date: 2026-12-06T13:55:00+11:00
draft: false
tags: ["linux", "unix", "shell", "bash", "zsh", "fish", "dotfiles", "x11", "wayland"]
categories: ["tools"]
author: "Arran Ubels"
discussion: "https://github.com/arran4/blog/discussions/301"
---
<!-- cspell:words bashrc bashenv bashprofile zshenv zprofile zshrc zlogin zlogout ZDOTDIR dash argv Zsh zsh rsh sshd rcfile POSIX SemVer fishrc confdirs sysconf config PTY basename basenames ZDOTDIR noprofile norc readlink rsvg getty sshd xinit xinitrc xserverrc Xsession xsessionrc xsession xsessions Xresources xwayland Xwayland Wayland SDDM GDM LightDM XDM PAM pam_systemd pam_env loginctl autostart freedesktop hyprland Hyprland compositor mksh mkshrc kshrc tcsh tcshrc cshrc cshdirs csh posh oksh yash Nushell Elvish Xonsh PowerShell OpenRC baselayout envd skel GLOBSORT p20 Portage gentoo prefixify equery confdirs sysconf XDG argv ZDOTDIR noprofile norc readlink rsvg noninteractive symlink TTY PTY startx BusyBox pwsh noshell ash ksh93u mkshrc cshrc tcshrc libexec GoCDM confdirs sysconf PSHOME xprofile XDG greeter basename basenames tty stdin stdout stderr TTY fedora Fedora Rawhide no-config PowerShell ttyerr ttyin p20 configfiles sha256sum checksum pwsh agetty Xclients xinitrc xprofile xmodmap Xmodmap Xkbmap xterm dbus Xsession agetty reexec NON_INTERACTIVE_LOGIN_SHELLS SSH_SOURCE_BASHRC zsh30 Zshenv Zprofile Zshrc Zlogin Zlogout umask CVS baselayout Zshrc noninteractive basename basenames read_init sysconf XDG_DATA_HOME XDG_DATA_DIRS glob globs noexec sysconf XDG_DATA_DIRS mkshrc no_config no_exec ASH_EXPAND_PRMT backports -->
A login can start a command interpreter, a remote command, an X11 desktop
or a Wayland session. Those are related but different startup paths. This
article maps the common Linux entry points first, then expands the
configuration files used by each shell, graphical launcher and distribution.

## The overall session startup map

[![Console, SSH, graphical login and existing process startup paths](session-overview.svg)](session-overview.png)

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

Each login lane now shows its own responsibility boundary. Existing processes do not perform another login simply by launching a child. Switching to an already active VT is not a fresh login; the console lane depicts a new text login.

On a typical Linux machine getty and login launch the account shell; SSH
may request that shell or execute a command using it. A graphical display
manager opens a session and launches a selected desktop entry. Subsystems,
containers, service managers and direct program execution can bypass the
ordinary shell path.

## Current shell startup and shutdown

The diagram below compares modern startup and shutdown behaviour across shell families. It is deliberately drawn with labelled decisions rather than
coloured paths, and repeats decisions where doing so avoids ambiguous routing.

[![Shell startup and shutdown decisions for modern command interpreters](startup.svg)](startup.png)

[Open the full PNG](startup.png) · [Open the SVG](startup.svg) · [Editable D2 source](startup.d2)

Circles are shell entry points, diamonds are decisions, rectangles are actions
and double circles are final exit states. Double-bordered rectangles (subprocess references) identify a named chart or a delegated process; the label specifies the destination. See [D2 double-border style](https://d2lang.com/tour/style/#double-border). File actions mean to source the file
if it exists, is readable, and is permitted by the applicable options. The
diagram is about automatic loading, not files explicitly sourced by other
configuration files. It assumes ordinary invocation, default startup options
and matching real/effective user and group IDs.

> [How Bash determines its flags](#how-shells-determine-their-type).
>
> **Distribution differences:** The OS-labelled nodes identify possible packaging changes; their labels name the corresponding comparison. See [distribution differences](#distribution-specific-differences)
> and [historical evolution](#historical-evolution) below.

## Version and implementation boundaries

| Shell or implementation | Reference versions | Scope |
| --- | --- | --- |
| `sh` | dash 0.5.12; BusyBox ash 1.37; Bash 5.2/5.3 as `sh` | Common login/profile and interactive ENV behaviour |
| Bash | GNU Bash 5.2 and 5.3 | Native invocation, including the remote-command exception |
| Zsh | Zsh 5.9 and 5.9.2 | Native invocation, normal RCS and GLOBAL_RCS settings |
| Fish | Fish 4.9.3 (4.x and 3.3 baseline) | Default configuration, including snippets and the no-config option |

These versions identify the documented behaviour rather than a claim that all
releases, builds and distributions have been experimentally tested. Older
Bash (including the 3.2 supplied on some macOS systems), other implementations
of `sh`, and Zsh's sh/ksh emulation need separate verification. POSIX
does not prescribe all of the login-profile conventions used by implementations.
In particular, `/bin/sh` is not a promise that the executable is dash or Bash.

## Four ordinary startup cases

Each cell lists the default order. The shell skips unavailable files. A
distribution or user startup file can explicitly source additional files.

| Invocation | dash / ash / Bash as sh | Bash | Zsh | Fish 4.9.3 |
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
and non-interactive invocations alike. In the 4.9.3 reference, user, system
and vendor snippets are considered together; the first matching basename
wins, and selected files execute in directory/glob order. Then the system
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

## How shells determine their type

This independent diagram compares login and interactive invocation flags. It is not
a prefix that must be followed inside every startup-file path.

**Login shell detection**

[![Login shell detection](shell-login-type.svg)](shell-login-type.png)

[Editable D2 source](shell-login-type.d2)

**Interactive shell detection**

[![Interactive shell detection](shell-interactive-type.svg)](shell-interactive-type.png)

[Editable D2 source](shell-interactive-type.d2)

Bash's login flag is true if its initial argument zero begins with a dash
or the login option is supplied. Interactive mode is true if forced with
-i, or if no -c command is supplied, there is no script operand (or -s
requests standard input), and both standard input and standard error are
terminals. These are independent tests.

The chart describes ordinary invocation; explicit negation, emulation, privileged execution and unusual option combinations may change individual results. Do not apply the Bash terminal test to every other shell. Dash's manual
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

## Shell families and additional interpreters

The main image includes sh/dash/BusyBox ash/Bash-as-sh, native Bash, Zsh,
Fish, mksh/ksh93, tcsh, traditional csh and PowerShell. Grouping applies
to the ordinary startup-file sequence, not all semantics. BusyBox ash
1.37 reads the two login profiles and interactive ENV in the same order
as dash; its automatic terminal detection differs (stdin and stdout).
See [BusyBox 1.37 source](https://sources.debian.org/src/busybox/1:1.37.0-6/shell/ash.c/).
The mksh and modern ksh93 grouping describes the normal non-privileged
profile pattern; their fallback rc filenames and build options differ.

PowerShell 7.4–7.6 on Linux is included as a non-POSIX comparison.
With -Login as the first argument, pwsh uses /bin/sh to run login
profiles; -NoProfile skips the four PowerShell profiles, which are
ordered all users/all hosts, all users/current host, current user/all
hosts, current user/current host. Host-specific files vary. -NonInteractive
forbids interactive prompts; it is not the POSIX terminal test.

Sources: [PowerShell command line](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh?view=powershell-7.6),
[PowerShell profiles](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_profiles?view=powershell-7.5),
[mksh](https://manpages.debian.org/trixie/mksh/mksh.1.en.html),
[ksh93](https://dyn.manpages.debian.org/testing/ksh/ksh93.1.en.html),
[tcsh](https://manpages.debian.org/trixie/tcsh/tcsh.1.en.html),
[csh](https://manpages.debian.org/trixie/csh/csh.1.en.html).

FreeBSD sh, NetBSD ash, yash, posh, oksh, Nushell, Elvish and Xonsh
remain additional research candidates; their sequences are not inferred
from other implementations.

## Graphical login: X11 and Wayland

[![X11 startx, X11 display-manager login and Wayland session startup](graphical.svg)](graphical.png)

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

### Display managers compared

[![SDDM, LightDM and GDM session wrapper responsibilities](display-managers.svg)](display-managers.png)

[Editable D2 source](display-managers.d2)

Double-bordered rectangles identify a reference to a named chart or a delegated process. They distinguish a call or execution handoff from a local action. A shell script that uses exec replaces itself rather than returning; a supervising launcher waits for its child. Where the installed wrapper is configurable, the diagram explicitly identifies that boundary rather than inventing a fixed sequence.

The upstream SDDM and GDM comparisons are pinned to source snapshots, not claims that every installed version or distribution uses those exact scripts. GDM's X11 branch applies only where supported. LightDM uses a configurable session-wrapper; Debian lightdm 1.26.0-4 sets it to /etc/X11/Xsession. Other packaging, including Ubuntu, may supply different profile-loading wrappers. Check the installed configuration and wrapper rather than assuming all LightDM installations read the same files.

### DM profiles: SDDM

[![SDDM shell-specific profile dispatch for X11 and Wayland](dm-profiles.svg)](dm-profiles.png)

[Editable D2 source](dm-profiles.d2)

SDDM's two upstream wrappers share shell selection but differ in what they execute. Bash and Zsh are started in login command mode; Fish additionally receives Bourne profiles sourced by the wrapper. csh/tcsh are started with a command and explicitly source system and user login files; this is not the ordinary csh login sequence. Other shells use direct sourcing of /etc/profile and ~/.profile in the wrapper. For X11, a guard prevents repeating profile imports when the shell re-executes the Xsession script. For Wayland the command itself is executed. The exec handoff does not imply a normal shell logout.

Sources: [SDDM Xsession](https://github.com/sddm/sddm/blob/d0937bc937d6d3105dfbc38d140bb262510ca3d4/data/scripts/Xsession), [SDDM wayland-session](https://github.com/sddm/sddm/blob/d0937bc937d6d3105dfbc38d140bb262510ca3d4/data/scripts/wayland-session).

### X11 hooks

[![X11 hooks for upstream SDDM, upstream GDM and Debian Xsession](x11-hooks.svg)](x11-hooks.png)

[Editable D2 source](x11-hooks.d2)

These wrappers differ even though the selected session is X11 in every lane. The SDDM wrapper runs its own Xsession.d handling rather than universally invoking Debian's Xsession entry point. SDDM and GDM have different profile, resource and hook order; Debian Xsession is an independent policy script. Actions are conditional on the files being available and any wrapper-specific tests. This is the normal successful path: sourced scripts can change control flow or exec another program, so later actions are not guaranteed.

Sources: [SDDM Xsession](https://github.com/sddm/sddm/blob/d0937bc937d6d3105dfbc38d140bb262510ca3d4/data/scripts/Xsession), [GDM Xsession](https://github.com/GNOME/gdm/blob/431ca6b95c03abcc0c99198660e5c2b6fd9d0210/data/Xsession.in), [Debian Xsession manual](https://manpages.debian.org/trixie/x11-common/Xsession.5.en.html), [Debian LightDM package default](https://sources.debian.org/src/lightdm/1.26.0-4/debian/01_debian.conf).

### GDM launchers

[![GDM X11 and native Wayland launcher comparison](gdm-launchers.svg)](gdm-launchers.png)

[Editable D2 source](gdm-launchers.d2)

The native Wayland launcher is a compiled session supervisor, not another login shell. It obtains or starts the session D-Bus, imports the user activation environment, combines it with the launch environment, removes stale display variables as appropriate, parses the selected command into arguments and starts it directly. It connects to GDM and handles registration if the selected session does not register itself. It monitors its children and handles termination. The selected command (for example a desktop session) is responsible for starting the compositor; GDM's launcher does not implement Wayland.

The X11 counterpart starts the X server, sets up the session bus and activation environment, and starts GDM's Xsession script rather than directly spawning the selected desktop command. That script explicitly sources Bourne profiles and performs X-specific configuration. The Wayland path does not automatically inherit these Xsession actions. This difference is specific to the examined GDM code; it is not a requirement of either display protocol. Error paths are omitted from the diagrams for readability.

Sources: [GDM session selection](https://github.com/GNOME/gdm/blob/431ca6b95c03abcc0c99198660e5c2b6fd9d0210/daemon/gdm-session.c), [GDM X launcher](https://github.com/GNOME/gdm/blob/431ca6b95c03abcc0c99198660e5c2b6fd9d0210/daemon/gdm-x-session.c), [GDM Wayland launcher](https://github.com/GNOME/gdm/blob/431ca6b95c03abcc0c99198660e5c2b6fd9d0210/daemon/gdm-wayland-session.c), [GDM Xsession](https://github.com/GNOME/gdm/blob/431ca6b95c03abcc0c99198660e5c2b6fd9d0210/data/Xsession.in).

A getty prepares a text terminal and usually starts login. A login manager authenticates, opens the session, chooses the user and environment, launches the command and arranges cleanup. The display infrastructure and desktop remain distinct responsibilities. A login manager such as GoCDM should explicitly decide whether to import shell profiles, use a distribution session wrapper, or directly launch a session with the supplied environment; none of these follows automatically from choosing Wayland. Switching to an already active VT does not perform a fresh login.

LightDM references: [configuration](https://wiki.freedesktop.org/Software/LightDM/CommonConfiguration/), [Debian package configuration](https://sources.debian.org/src/lightdm/1.26.0-4/debian/01_debian.conf), [Debian wrapper differences](https://wiki.debian.org/LightDM).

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

Use this section to select a startup flow for the shell version you have installed. A version range describes the ordinary startup behaviour shown, not every change to the interpreter. Identical flows are shown once. Amber decisions or actions identify the version-dependent part, and common stages rejoin instead of repeating the entire flow.

There are two evidence levels: **release boundary** means the before/after transition is established by tagged source and/or release notes; **sampled range** means the listed checkpoints match, but the intervening releases have not all been inspected. See the [version verification record](#version-verification-record) for exact sources, observations and limitations. The latter is a useful reference, not a guarantee about an unexamined version. Earlier or later versions outside the displayed bounds are not classified.

| Shell | Version range | Flow and evidence |
| --- | --- | --- |
| Bash | 2.05a–5.3 | [Shared core](#bash-history); sampled range |
| Zsh | 3.0.8–5.9.2 | [Shared core](#zsh-history); sampled range |
| Fish | 3.5–4.9.3 | [Fish flow](#fish-history); user data vendor path added in 3.5 |
| Fish | 3.3–3.4.x | Same flow; --no-config available, XDG_DATA_DIRS vendor lookup |
| Fish | 3.1–3.2.x | Same order; no --no-config, expanded vendor lookup |
| Fish | 2.3–3.0.x | Same order; compiled vendor path, no --no-config |
| Fish | 2.0–2.2.x | No snippet stage |
| dash | 0.5.8–0.5.12 | [Shared core](#dash-busybox-ash-mksh-and-tcsh-history); sampled range |
| BusyBox ash | 1.27–1.37 | [HOME-relative profile and expanded ENV](#dash-busybox-ash-mksh-and-tcsh-history); sampled continuity |
| BusyBox ash | 1.26.0–1.26.2 | HOME-relative profile and ENV expansion, except builds with ASH_EXPAND_PRMT disabled |
| BusyBox ash | 1.22–1.25.x | HOME-relative profile; ENV path used without expansion; transition checked at 1.21.1 and 1.22.0 |
| BusyBox ash | 1.20–1.21.x | Same pipeline, relative .profile |
| mksh | R40+CVS–R59c | [Shared core](#dash-busybox-ash-mksh-and-tcsh-history); sampled range |
| tcsh | 6.20.00–6.24.13 | [Shared core](#dash-busybox-ash-mksh-and-tcsh-history); sampled range |

### Bash history

[![Shared ordinary Bash startup flow across sampled releases](bash-history.svg)](bash-history.png)

[Editable D2 source](bash-history.d2)

The login-file search, ordinary interactive rc and native noninteractive BASH_ENV mechanisms match at the documented [2.05a](https://www.faqs.org/docs/bashman/bashref_63.html), [4.3.30](https://durak.org/sean/pubs/software/bash-4.3.30/bashref_24.html), [5.1](https://sources.debian.org/data/main/b/bash/5.1-2%2Bdeb11u1/doc/bashref.html) and [5.2/5.3](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html) checkpoints. One flow covers that shared core. The [2.05a compatibility notes](https://sources.debian.org/src/bash/2.05a-11/COMPAT/) explicitly record changes from 1.14 to 2.0 involving native noninteractive BASH_ENV and POSIX-mode ENV rules. Those notes do not establish the complete older flow. Remote exceptions, noninteractive login invocation and compilation flags are not verified across every release. The 2.0–2.05 interval and releases before 2.0 remain outside the sampled range. The current flow includes modern logout and exceptional invocation rules; those are not established for the entire sampled interval.

### Zsh history

[![Shared ordinary Zsh startup and logout sequence](zsh-history.svg)](zsh-history.png)

[Editable D2 source](zsh-history.d2)

The [3.0.8 archived manual](https://carta.tech/man/zsh30all), tagged initialization source at [4.0.9](https://github.com/zsh-users/zsh/blob/zsh-4.0.9/Src/init.c), [5.0.8](https://github.com/zsh-users/zsh/blob/zsh-5.0.8/Src/init.c), [5.4.2](https://github.com/zsh-users/zsh/blob/zsh-5.4.2/Src/init.c) and [current manual](https://zsh.sourceforge.io/Doc/Release/Files.html) agree on the ordinary initialization file sequence. Global paths are normalized to upstream defaults; Debian 3.0.8 used /etc/zsh30. Build-specific paths, RCS options and emulation are not covered by the shared range. The intervening release tags and earlier releases have not all been examined.

### Fish history

[![One Fish startup flow with version-dependent branches](fish-history.svg)](fish-history.png)

[Editable D2 source](fish-history.d2)

The earlier documentation listed the system config before snippets. Tagged executable source contradicts that order: read_init sources the shipped config, then system config, then user config; the shipped config itself sources snippets starting in 2.3. Thus the snippets precede the system config in the examined 2.3, 2.7 and 3.0 releases as well as modern releases. The 3.1 documentation reflects the actual ordering rather than establishing an implementation reorder.

| Transition | Evidence |
| --- | --- |
| 2.0–2.2 | [2.0 startup source](https://github.com/fish-shell/fish-shell/blob/2.0.0/fish.cpp), [2.2 shipped config](https://github.com/fish-shell/fish-shell/blob/2.2.0/share/config.fish) |
| 2.3.0 | [Shipped config adds snippet sourcing](https://github.com/fish-shell/fish-shell/blob/2.3.0/share/config.fish), [release notes](https://fishshell.com/docs/2.3/index.html) |
| 2.7.1 and 3.0.0/3.0.2 | [2.7.1 shipped config](https://github.com/fish-shell/fish-shell/blob/2.7.1/share/config.fish), [3.0.0 shipped config](https://github.com/fish-shell/fish-shell/blob/3.0.0/share/config.fish), [3.0.2 startup source](https://github.com/fish-shell/fish-shell/blob/3.0.2/src/fish.cpp) |
| 3.1.0 | [XDG_DATA_DIRS vendor lookup](https://github.com/fish-shell/fish-shell/blob/3.1.0/share/config.fish), [manual](https://fishshell.com/docs/3.1/index.html) |
| 3.3.0 | [Startup skip condition](https://github.com/fish-shell/fish-shell/blob/3.3.0/src/fish.cpp), [release notes](https://fishshell.com/docs/3.3/relnotes.html) |
| 3.5.0 | [User-data vendor directory added](https://github.com/fish-shell/fish-shell/blob/3.5.0/share/config.fish), [release notes](https://fishshell.com/docs/current/relnotes.html) |
| 4.0.0 and 4.9.3 | [4.0.0 shipped config](https://github.com/fish-shell/fish-shell/blob/4.0.0/share/config.fish), [4.9.3 shipped config](https://github.com/fish-shell/fish-shell/blob/4.9.3/share/config.fish) |

The examined source loops through user, system and vendor directory glob results in that order and skips duplicate basenames. The figure does not imply a global sort across all directories. The shipped/internal config is not intended for user editing. The version-qualified decisions describe available configuration features, not version comparisons performed by Fish itself. The chart covers normal invocation (not syntax-check-only mode); releases before 2.0 and individual patch changes remain outside this source survey.

### dash, BusyBox ash, mksh and tcsh history

**dash — shared sampled range**

[![dash ordinary startup](dash-history.svg)](dash-history.png)

[Editable D2 source](dash-history.d2)

**BusyBox ash — version-dependent profile location**

[![BusyBox ash version-aware startup](busybox-history.svg)](busybox-history.png)

[Editable D2 source](busybox-history.d2)

**mksh — shared sampled range**

[![mksh ordinary startup](mksh-history.svg)](mksh-history.png)

[Editable D2 source](mksh-history.d2)

**tcsh — shared sampled range**

[![tcsh ordinary startup](tcsh-history.svg)](tcsh-history.png)

[Editable D2 source](tcsh-history.d2)

| Shell | Evidence |
| --- | --- |
| dash | [0.5.8](https://manpages.debian.org/stretch/dash/dash.1.en.html), [0.5.11](https://manpages.debian.org/bullseye/dash/dash.1.en.html), [0.5.12](https://manpages.debian.org/bookworm/dash/dash.1.en.html) |
| BusyBox ash | [1.20.0](https://github.com/mirror/busybox/blob/1_20_0/shell/ash.c), [1.21.1](https://github.com/mirror/busybox/blob/1_21_1/shell/ash.c), [1.22.0](https://github.com/mirror/busybox/blob/1_22_0/shell/ash.c), [1.23.0](https://github.com/mirror/busybox/blob/1_23_0/shell/ash.c), [1.25.0](https://github.com/mirror/busybox/blob/1_25_0/shell/ash.c), [1.30.0](https://github.com/mirror/busybox/blob/1_30_0/shell/ash.c), [1.35.0](https://github.com/mirror/busybox/blob/1_35_0/shell/ash.c), [1.37 package](https://sources.debian.org/src/busybox/1:1.37.0-6/shell/ash.c/) |
| mksh | [R40+CVS](https://manpages.debian.org/wheezy/mksh/mksh.1.en.html), [R54](https://manpages.debian.org/stretch/mksh/mksh.1.en.html), [R59c](https://manpages.debian.org/trixie/mksh/mksh.1.en.html) |
| tcsh | [6.20](https://manpages.debian.org/stretch/tcsh/tcsh.1.en.html), [6.24](https://manpages.debian.org/trixie/tcsh/tcsh.1.en.html) |

BusyBox ash changed the user login profile from a current-directory-relative .profile to a HOME-relative path between the 1.21.1 and 1.22.0 stable tags. The [original patch discussion](https://www.mail-archive.com/busybox%40busybox.net/msg18025.html) also identifies the change. Later changes also affect ENV expansion and the 1.26 build-dependent profile path; see the original upstream changes below. dash, mksh and tcsh have matching sampled core startup orders, so their previous duplicate pipelines have been removed. Privileged invocation, compile-time variations and individual patches remain outside the comparison.

### Version verification record

Verification date: 2026-12-09. The entries below identify the exact tag or manual package and the part of the flow examined. These are source inspections and manual comparisons, not runtime tests. They do not verify every intervening patch, every invocation option, or vendor modifications. A range is supported only to the extent stated in its evidence: a documented transition and matching later samples do not prove the absence of all subsequent changes. The shared diagrams remain useful for the listed checkpoints; unexamined releases within a sampled interval are **not individually verified**.

#### Fish source checkpoints

The tagged shipped configuration files were inspected for the snippet loop and vendor-directory construction; early releases were inspected for the absence of this loop. The tag links lead to the relevant lines where present.

| Release | Tagged source | Observation |
| --- | --- | --- |
| 2.0.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/2.0.0/share/config.fish) | No conf.d loader in shipped config. |
| 2.1.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/2.1.0/share/config.fish) | No conf.d loader in shipped config. |
| 2.2.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/2.2.0/share/config.fish) | No conf.d loader in shipped config. |
| 2.3.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/2.3.0/share/config.fish#L182-L188) | User, system, compiled extra directory; source within shipped config. |
| 2.7.1 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/2.7.1/share/config.fish#L242-L250) | Same directory order. |
| 3.0.2 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.0.2/share/config.fish#L297-L305) | Same directory order; no expanded vendor lookup. |
| 3.1.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.1.0/share/config.fish#L70-L92) | Adds XDG_DATA_DIRS vendor lookup. |
| 3.2.2 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.2.2/share/config.fish#L54-L81) | XDG_DATA_DIRS lookup; matches 3.3.0 shipped config. |
| 3.3.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.3.0/share/config.fish#L54-L81) | Same vendor configuration as 3.2.2. |
| 3.4.1 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.4.1/share/config.fish#L54-L81) | No user-data vendor directory. |
| 3.5.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/3.5.0/share/config.fish#L45-L72) | Adds user-data vendor directory before XDG_DATA_DIRS. |
| 4.0.0 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/4.0.0/share/config.fish#L43-L70) | Retains user-data and XDG_DATA_DIRS vendor paths. |
| 4.9.3 | [share/config.fish](https://github.com/fish-shell/fish-shell/blob/4.9.3/share/config.fish#L156-L164) | Retains ordered directory traversal and basename masking. |

The outer initialization and startup skip condition were checked separately:

| Release | Tagged source | Observation |
| --- | --- | --- |
| 2.2.0 | [fish.cpp](https://github.com/fish-shell/fish-shell/blob/2.2.0/fish.cpp#L340-L347) | Shipped, system, user config; no snippets in shipped config. |
| 2.3.0 | [src/fish.cpp](https://github.com/fish-shell/fish-shell/blob/2.3.0/src/fish.cpp#L339-L346) | Same outer order; snippet loop runs inside shipped config. |
| 3.0.2 | [src/fish.cpp](https://github.com/fish-shell/fish-shell/blob/3.0.2/src/fish.cpp#L194-L202) | Same outer order; no reorder of system and snippets. |
| 3.2.2 | [src/fish.cpp](https://github.com/fish-shell/fish-shell/blob/3.2.2/src/fish.cpp#L240-L248) | No no-config option found in inspected startup source. |
| 3.3.0 | [src/fish.cpp](https://github.com/fish-shell/fish-shell/blob/3.3.0/src/fish.cpp#L502-L504) | Startup initialization gated by no_exec and no_config; long option declared at line 276. |
| 3.4.1 | [src/fish.cpp](https://github.com/fish-shell/fish-shell/blob/3.4.1/src/fish.cpp#L512-L514) | Same configuration skip condition. |

Transition evidence: [2.2.0 to 2.3.0 shipped config](https://github.com/fish-shell/fish-shell/blob/2.3.0/share/config.fish#L179-L189), [3.0.2 to 3.1.0 vendor lookup](https://github.com/fish-shell/fish-shell/blob/3.1.0/share/config.fish#L70-L92), [3.2.2 to 3.3.0 option declaration](https://github.com/fish-shell/fish-shell/blob/3.3.0/src/fish.cpp#L276-L276), and [3.4.1 to 3.5.0 vendor lookup](https://github.com/fish-shell/fish-shell/blob/3.5.0/share/config.fish#L45-L72). The [3.5 release notes](https://fishshell.com/docs/3.5/relnotes.html) corroborate the user-data vendor path change. The ordinary order and vendor paths after these boundaries are sampled, not checked at every tag; the last examined configuration is 4.9.3.

#### BusyBox ash source checkpoints

| Release | Tagged source | Observation |
| --- | --- | --- |
| 1.20.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_20_0/shell/ash.c#L13181-L13196) | Relative .profile; interactive ENV. |
| 1.21.1 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_21_1/shell/ash.c#L13229-L13244) | Relative .profile; last stable checkpoint before change. |
| 1.22.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_22_0/shell/ash.c#L13228-L13248) | Checks HOME; constructs HOME/.profile; interactive ENV. |
| 1.23.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_23_0/shell/ash.c#L13264-L13284) | Same HOME-based profile choice. |
| 1.25.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_25_0/shell/ash.c#L13197-L13217) | Same HOME-based profile choice. |
| 1.30.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_30_0/shell/ash.c#L14217-L14234) | HOME check and expanded $HOME/.profile; interactive ENV. |
| 1.35.0 | [shell/ash.c](https://github.com/mirror/busybox/blob/1_35_0/shell/ash.c#L14651-L14667) | Same HOME-based choice. |
| 1.37.0-6 | [Debian package source](https://sources.debian.org/src/busybox/1:1.37.0-6/shell/ash.c/) | Reference package; not a separate verification of every upstream 1.37 release. |

The relative-to-HOME transition is demonstrated by adjacent stable releases 1.21.1 and 1.22.0. Later tags listed above support continuity at those points only, with the 1.26 expansion exception documented below.

#### Original upstream changes

The release checkpoints establish what shipped. The following original commits explain the changes. Dates are commit author dates, not release dates. Each linked diff was inspected on 2026-12-10.

| First affected release | Change | Original commit and discussion |
| --- | --- | --- |
| Fish 2.3.0 | Configuration snippet hierarchy and precedence; snippets before system configuration | [c1b384e](https://github.com/fish-shell/fish-shell/commit/c1b384e5d3f2f46e7d7a1b41e31c7aadc1d9ce28), 2015-10-20; [issue #1956](https://github.com/fish-shell/fish-shell/issues/1956). The original diff explicitly documents the order. |
| Fish 2.3.0 | Build-configurable vendor directories | [484c148](https://github.com/fish-shell/fish-shell/commit/484c1484c9ae01354b1910bae5ed8a729e00b3be), 2016-04-04; [issue #2113](https://github.com/fish-shell/fish-shell/issues/2113) |
| Fish 3.1.0 | XDG_DATA_DIRS vendor lookup | [e378260](https://github.com/fish-shell/fish-shell/commit/e3782603ec4695bec6544b40817e66db006d0627), 2019-12-12; [PR #6428](https://github.com/fish-shell/fish-shell/pull/6428), [issue #5029](https://github.com/fish-shell/fish-shell/issues/5029); [fallback correction d972623](https://github.com/fish-shell/fish-shell/commit/d972623191e9e55fa8cbdaaafe288370cdbbad7c), 2020-01-19 |
| Fish 3.3.0 | --no-config bypasses initialization | [52f56e2](https://github.com/fish-shell/fish-shell/commit/52f56e2119c41864054c211350cef6dd8299d8a4), 2021-02-15; [merged PR #7921](https://github.com/fish-shell/fish-shell/pull/7921) |
| Fish 3.5.0 | User-data vendor directory | [55f0f2d](https://github.com/fish-shell/fish-shell/commit/55f0f2de4ca34a53b8f5559e6a5f35bd4f5dc5d4), 2022-04-19; [merged PR #8887](https://github.com/fish-shell/fish-shell/pull/8887) |
| BusyBox 1.22.0 | HOME-relative login profile | [4ef1439](https://github.com/mirror/busybox/commit/4ef1439c593daadeffb3f00eaaf49e190a3039e1), 2013-03-15; [original mailing-list patch](https://www.mail-archive.com/busybox%40busybox.net/msg18025.html) |
| BusyBox 1.26.0 | Expand ENV and use expansion to resolve the HOME-relative profile | [2eb0a7e](https://github.com/mirror/busybox/commit/2eb0a7e1b9a579ba34e4780c9ed8e74f38bc6b85), 2016-10-27; [1.25.1 before](https://github.com/mirror/busybox/blob/1_25_1/shell/ash.c#L13197-L13205), [1.26.0 after](https://github.com/mirror/busybox/blob/1_26_0/shell/ash.c#L13483-L13488) |
| BusyBox 1.27.0 | Fix profile expansion when prompt expansion is disabled | [f56ddf2](https://github.com/mirror/busybox/commit/f56ddf2e4ce42d7914d048f42fd952302027e8a3), 2017-06-27; [original commit announcement](https://lists.busybox.net/pipermail/busybox-cvs/2017-June/036856.html), [1.26.2 before](https://github.com/mirror/busybox/blob/1_26_2/shell/ash.c#L2450-L2453), [1.27.0 after](https://github.com/mirror/busybox/blob/1_27_0/shell/ash.c#L2462) |

The Fish snippet introduction originally documented snippets before the system configuration, so the source and introducing commit agree. No implementation reorder in 3.1 has been demonstrated. The precise documentation-only commit responsible for the misleading later wording has not been located.

In the inspected BusyBox 1.26.0, 1.26.1 and 1.26.2 tags, the expansion function is an identity macro if ASH_EXPAND_PRMT is disabled. Those builds attempt to open the literal dollar-prefixed HOME profile path instead of expanding it; ENV is not expanded either. The 1.27.0 tag contains the fix. This is a build-dependent exception, not a return to current-directory-relative .profile. Distribution backports may alter the boundary.

No original change commit is claimed for the shared Bash, Zsh, dash, mksh and tcsh sampled core ranges: these are matching checkpoints rather than demonstrated transitions.

#### Shared core checkpoints

| Shell and release | Evidence and exact scope |
| --- | --- |
| Bash 2.05a | [Archived Startup Files section](https://www.faqs.org/docs/bashman/bashref_63.html): login profile precedence, ordinary interactive rc, native noninteractive environment file. |
| Bash 4.3.30 | [Versioned manual, Startup Files](https://durak.org/sean/pubs/software/bash-4.3.30/bashref_24.html): same core mechanisms; logout wording differs from the modern manual and is not proof of identical exit behaviour. |
| Bash 5.1 | [Debian 5.1-2+deb11u1 manual, Bash Startup Files](https://sources.debian.org/data/main/b/bash/5.1-2%2Bdeb11u1/doc/bashref.html#Bash-Startup-Files): same core, explicitly describes interactive login exit and noninteractive login exit builtin. |
| Bash 5.2/5.3 | [GNU Startup Files](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html): current reference; each version-specific source tag still needs independent checking. |
| Zsh 3.0.8 | [Archived manual](https://carta.tech/man/zsh30all): ordinary file sequence, distro paths normalized. |
| Zsh 4.0.9 | [Src/init.c](https://github.com/zsh-users/zsh/blob/zsh-4.0.9/Src/init.c#L910-L936): global then user env, login profile, interactive rc, login file; logout not independently checked by this excerpt. |
| Zsh 5.0.8 | [Src/init.c](https://github.com/zsh-users/zsh/blob/zsh-5.0.8/Src/init.c#L1213-L1253): global then user env, login profile, interactive rc, login file; logout not independently checked by this excerpt. |
| Zsh 5.4.2 | [Src/init.c](https://github.com/zsh-users/zsh/blob/zsh-5.4.2/Src/init.c#L1228-L1268): global then user env, login profile, interactive rc, login file; logout not independently checked by this excerpt. |
| Zsh 5.9–5.9.2 | [Current Startup/Shutdown Files](https://zsh.sourceforge.io/Doc/Release/Files.html): reference sequence; individual tags not independently verified by this manual. |
| dash 0.5.8-2.4 | [Debian stretch manual, Invocation and FILES](https://manpages.debian.org/stretch/dash/dash.1.en.html): login profile files, interactive ENV; exact package version in page footer. |
| dash 0.5.11+git20200708+dd9ef66-5 | [Debian bullseye manual](https://manpages.debian.org/bullseye/dash/dash.1.en.html): same core. |
| dash 0.5.12-2 | [Debian bookworm manual](https://manpages.debian.org/bookworm/dash/dash.1.en.html): same core. |
| mksh R40+CVS | [Wheezy manual, Startup files](https://manpages.debian.org/wheezy/mksh/mksh.1.en.html): ordinary interactive ENV or default rc. |
| mksh R54 | [Stretch manual, Startup files](https://manpages.debian.org/stretch/mksh/mksh.1.en.html): profile order and expanded ENV/default rc. |
| mksh R59c | [Trixie manual, Startup files and FILES](https://manpages.debian.org/trixie/mksh/mksh.1.en.html): same choices; compiled rc location may differ. |
| tcsh 6.20 | [Stretch manual, Startup and shutdown](https://manpages.debian.org/stretch/tcsh/tcsh.1.en.html): normal compiled startup order; alternative compiled order documented. |
| tcsh 6.24 | [Current package manual, Startup and shutdown](https://manpages.debian.org/unstable/tcsh/tcsh.1.en.html): corresponding normal order and logout; alternate compile-time order remains possible. |

No full-release equivalence or exact first/last supported release is inferred from the shared core checkpoints. For Bash and Zsh in particular, the matching evidence is narrower than all the exceptional startup or logout paths shown in the modern reference. Consult the exact installed release for those paths.

### Historical coverage limits

The main chart also documents ksh93, traditional csh and PowerShell. Their historical release boundaries have not yet been established here. They are not marked unchanged merely because no change has been found. Further release-tag and runtime checking is necessary for a comprehensive history of all supported versions.

## Distribution-specific differences

The generic shell startup diagrams above show
upstream behaviour. Distribution packages can compile additional startup
paths into the shell, install startup scripts that source other scripts,
and provide initial user dotfiles. These are three distinct mechanisms.

### Distribution startup paths

**Bash — interactive startup and logout**

[![Bash — interactive startup and logout](distribution-bash.svg)](distribution-bash.png)

[Editable D2 source](distribution-bash.d2)

**Zsh — ordinary startup and logout**

[![Zsh — ordinary startup and logout](distribution-zsh.svg)](distribution-zsh.png)

[Editable D2 source](distribution-zsh.d2)

**BusyBox ash — distribution login scripts**

[![BusyBox ash — distribution login scripts](distribution-ash.svg)](distribution-ash.png)

[Editable D2 source](distribution-ash.d2)

Each shell has its own horizontal comparison, with the upstream reference first. Each comparison is a separate wide image, rather than wrapping comparable flows into a mosaic. Only distributions with a documented difference appear in the image. White nodes are common behaviour; coloured nodes also say ADDED or PATH, distinguishing extra steps from a changed compiled path. Purple denotes Gentoo, red Debian, blue Fedora, cyan Arch and light blue Alpine. The Bash row compares ordinary interactive invocation; the Zsh and ash rows cover ordinary login and interactive combinations. See the current shell chart for other Bash invocation paths. Default user skeleton scripts are not guaranteed to exist in an established home directory.

| Shell | Package or distribution | Verified difference or finding |
| --- | --- | --- |
| Bash | Gentoo 5.3_p20-r1 | profile.env, profile.d, /etc/bash/bashrc and bashrc.d; compiled system rc and logout |
| Bash | Debian 5.3-4 | Compiled /etc/bash.bashrc and /etc/bash.bash_logout; packaged /etc/profile imports; NON_INTERACTIVE_LOGIN_SHELLS and SSH_SOURCE_BASHRC enabled |
| Bash | Fedora documented configuration | Profile scripts and default user skeleton source /etc/bashrc; exact release-specific source still to verify |
| Bash | Arch documented package | System bashrc and logout paths and packaged profile imports |
| Zsh | Debian 5.9.2-1 | Global startup and logout paths under /etc/zsh; path also documented in Debian 5.8 and 5.9 |
| Zsh | Arch 5.9.2 | Global files under /etc/zsh; global zprofile sources /etc/profile |
| Zsh | Gentoo 5.9.2 | Global files under /etc/zsh; zprofile imports profile.env and readable profile.d scripts |
| ash | Alpine baselayout 3.8.0 | Packaged /etc/profile sets PATH, PAGER, umask and prompt, then sources readable /etc/profile.d/*.sh ([package source](https://github.com/alpinelinux/aports/blob/master/main/alpine-baselayout/profile), blob fbc3ba0cd506424c1b67b1a2397aa1097803ad25) |
| Zsh | Fedora 44 (5.9-19.fc44) | **No modification to the global startup-file locations found.** Package lists upstream /etc paths; script contents and skeleton differences have not been compared, so this is not a claim of no modifications at all. No redundant lane is shown. |

No checked package is labelled wholly unmodified unless both startup path and relevant script behaviour have been established. Historical Fedora Zsh modifications are documented in [Fedora bug 225454](https://bugzilla.redhat.com/show_bug.cgi?id=225454): the 4.2.6-1 package sourced /etc/profile from /etc/zprofile and conditionally sourced profile.d from /etc/zshrc; the report also identifies 4.3.4 as affected. This is a documented historical script difference, not evidence that it was removed from the current package. The modern Fedora file list alone cannot establish that. Debian's older 3.0.8 parallel-install package used /etc/zsh30, rather than the modern /etc/zsh. That was a packaging-specific path, not an upstream shell change. Arch's separate global Zsh paths were also documented in [a 2016 package issue](https://bugs.archlinux.org/task/48992). Other distribution and shell combinations remain unverified, including Fish, rather than being marked unchanged.

References: [Bash startup](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html), [Debian Bash build patch](https://sources.debian.org/patches/bash/5.3-4/deb-bash-config.diff/), [Fedora configuration example](https://fedoramagazine.org/customizing-bash/), [Arch Bash](https://wiki.archlinux.org/title/Bash), [Arch Bash package files](https://archlinux.org/packages/core/x86_64/bash/files/), [Debian Zsh 5.9.2](https://manpages.debian.org/unstable/zsh-common/zsh.1.en.html), [Debian Zsh 5.8](https://manpages.debian.org/bullseye/zsh-common/zsh.1.en.html), [Fedora 44 Zsh files](https://packages.fedoraproject.org/pkgs/zsh/zsh/fedora-44.html), [Arch Zsh manual](https://man.archlinux.org/man/zsh.1.en), [Arch Zsh setup](https://wiki.archlinux.org/title/Zsh), [Gentoo Zsh ebuild](https://github.com/gentoo/gentoo/blob/master/app-shells/zsh/zsh-5.9.2.ebuild) (blob a37445a26386c094cc1a4b8543f79672d9a6588a), [Gentoo Zsh profile](https://github.com/gentoo/gentoo/blob/master/app-shells/zsh/files/zprofile-6) (blob 11070d7f8d050b65a4b542dcf9d1d4c935aa82a7), [Debian Zsh 3.0.8](https://carta.tech/man/zsh30all).

### Gentoo: Bash

Reference: Gentoo app-shells/bash 5.3_p20-r1 and the baselayout profile
source inspected on 7 December 2026, normal non-Prefix installation.
Installed configuration can differ because of configuration protection,
package version, Prefix and local modifications.

The Gentoo flow appears in the Bash row of the distribution paths chart above.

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
in the normal Bash login logout sequence. The distribution chart identifies the different sources of invocation; the paragraphs above expand the script details.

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

Additional distribution comparisons require exact packaged scripts and build options. The combined chart records verified differences rather than suggesting a complete distro-by-shell matrix.

### Graphical sessions on Gentoo

The Gentoo Bash panel compares shell startup only. For a
Gentoo graphical login, also inspect the installed display manager
package and its session wrapper, the selected session desktop entry,
the PAM policy and the desktop/compositor's own configuration. On
Gentoo, both OpenRC and systemd installations are possible; the generic
graphical diagram's OS-labelled nodes identify these independently variable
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

### Diagram source index

The new detailed session diagrams link their exact source snapshots in the sections above: [DM profiles](#dm-profiles-sddm), [X11 hooks](#x11-hooks), and [GDM launchers](#gdm-launchers).

References are also recorded as comments in each editable D2 file. The links below identify the main evidence for each diagram; version ranges and package defaults have the limitations stated in their corresponding sections. A manual or installed file list is not a runtime test.

| Diagram | Source references |
| --- | --- |
| [startup](startup.d2) | [Bash startup and invocation](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html); [dash manual](https://manpages.debian.org/bookworm/dash/dash.1.en.html); [BusyBox 1.37 source](https://sources.debian.org/src/busybox/1:1.37.0-6/shell/ash.c/); [Zsh startup/shutdown](https://zsh.sourceforge.io/Doc/Release/Files.html); [Fish configuration (current)](https://fishshell.com/docs/current/language.html#configuration-files); [mksh](https://manpages.debian.org/trixie/mksh/mksh.1.en.html); [ksh93](https://dyn.manpages.debian.org/testing/ksh/ksh93.1.en.html); [tcsh](https://manpages.debian.org/trixie/tcsh/tcsh.1.en.html); [PowerShell profiles](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_profiles?view=powershell-7.5); [pwsh invocation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh?view=powershell-7.6) |
| [Login detection](shell-login-type.d2), [interactive detection](shell-interactive-type.d2) | [Bash invocation](https://www.gnu.org/software/bash/manual/html_node/Invoking-Bash.html); [dash invocation](https://manpages.debian.org/bookworm/dash/dash.1.en.html); [ash source](https://sources.debian.org/src/busybox/1:1.37.0-6/shell/ash.c/); [Zsh invocation](https://zsh.sourceforge.io/Doc/Release/Invocation.html); [Fish invocation](https://fishshell.com/docs/current/cmds/fish.html); [Fish runtime status](https://fishshell.com/docs/current/cmds/status.html); [mksh invocation](https://manpages.debian.org/trixie/mksh/mksh.1.en.html); [tcsh invocation](https://manpages.debian.org/trixie/tcsh/tcsh.1.en.html); [pwsh invocation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh?view=powershell-7.6) |
| [session overview](session-overview.d2) | [agetty](https://man7.org/linux/man-pages/man8/agetty.8.html); [login](https://man7.org/linux/man-pages/man1/login.1.html); [sshd](https://man.openbsd.org/sshd.8); [PAM session setup](https://www.freedesktop.org/software/systemd/man/latest/pam_systemd.html); [SDDM configuration](https://github.com/sddm/sddm/blob/develop/data/man/sddm.conf.rst.in) |
| [graphical](graphical.d2) | [startx](https://manpages.debian.org/trixie/xinit/startx.1.en.html); [Xsession](https://manpages.debian.org/trixie/x11-common/Xsession.5.en.html); [SDDM session wrappers](https://github.com/sddm/sddm/tree/develop/data/scripts); [XDG autostart](https://specifications.freedesktop.org/autostart/latest/); [systemd session targets](https://www.freedesktop.org/software/systemd/man/latest/systemd.special.html) |
| [display managers](display-managers.d2) | [SDDM scripts](https://github.com/sddm/sddm/tree/develop/data/scripts); [LightDM configuration](https://wiki.freedesktop.org/Software/LightDM/CommonConfiguration/); [Debian LightDM](https://wiki.debian.org/LightDM); [GNOME historical Wayland session notes](https://wiki.gnome.org/Initiatives/Wayland/SessionStart) |
| [Bash history](bash-history.d2) | [Current Bash](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html); [2.05a archive](https://ftp.gnu.org/pub/old-gnu/Manuals/bash-2.05a/html_node/bashref_63.html) |
| [Zsh history](zsh-history.d2) | [Current Zsh](https://zsh.sourceforge.io/Doc/Release/Files.html); [3.0.8 archive](https://carta.tech/man/zsh30all) |
| Distribution paths | [Bash](distribution-bash.d2), [Zsh](distribution-zsh.d2), [ash](distribution-ash.d2); package evidence in the [distribution paths section](#distribution-startup-paths) |
| Additional shell history | [dash](dash-history.d2), [BusyBox](busybox-history.d2), [mksh](mksh-history.d2), [tcsh](tcsh-history.d2); archived manuals and sources in the [history section](#dash-busybox-ash-mksh-and-tcsh-history) |
| [fish history](fish-history.d2) | [Fish 2.0](https://fishshell.com/docs/2.0/index.html); [Fish 2.1](https://fishshell.com/docs/2.1/index.html); [Fish 2.3](https://fishshell.com/docs/2.3/index.html); [Fish 2.7](https://fishshell.com/docs/2.7/index.html); [Fish 3.0](https://fishshell.com/docs/3.0/index.html); [Fish 3.1](https://fishshell.com/docs/3.1/index.html); [Fish release notes](https://fishshell.com/docs/4.0/relnotes.html); [Fish 4.9.3 reference](https://fishshell.com/docs/current/language.html) |



- [Fish current: Configuration files](https://fishshell.com/docs/current/language.html#configuration-files)
- [Fish current: Invocation](https://fishshell.com/docs/current/cmds/fish.html)
- [GNU Bash: Invoking Bash](https://www.gnu.org/software/bash/manual/html_node/Invoking-Bash.html)
- [GNU Bash: Bash Startup Files](https://www.gnu.org/software/bash/manual/html_node/Bash-Startup-Files.html)
- [Bash 5.1 manual, Debian source package](https://sources.debian.org/data/main/b/bash/5.1-2%2Bdeb11u1/doc/bashref.html) (older 5.1 reference for comparison)
- [dash 0.5.12 manual](https://manpages.debian.org/bookworm/dash/dash.1.en.html)
- [Zsh: Startup/Shutdown Files](https://zsh.sourceforge.io/Doc/Release/Files.html)


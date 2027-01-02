---
title: "Instructions for LLMs Generating Scripts for Humans to Run"
date: 2027-01-02T23:50:14+11:00
draft: false
guidance: ["manual-scripts"]
tags: ["ai-agents", "shell", "cli", "system-administration"]
categories: ["LLM Instructions", "Software Development"]
author: "Arran Ubels"
---

<!-- cspell:words idempotence noninteractive presigned subshell toplevel -->

An LLM can investigate a problem on a machine it cannot access directly by
generating a script for a person to run in a terminal and return the results.
The same process works for checking a configuration, performing a package
upgrade or completing GitHub work.

A script is a handoff to a person. Its purpose, changes and results should be
clear, with as little manual intervention as necessary. It should also make
clear what to do if it stops partway through.

Put the complete runnable script directly in the conversation or task card
as a copyable terminal block, so the person can inspect it and run it without
downloading a file. Length is not a reason to replace the block with a
download. An identical downloadable script is a useful additional option for
long or reusable work; it is not a prerequisite or a substitute for the block
unless the person explicitly asks for a file instead.

A one-off handoff should run as pasted, without the person setting
environment variables, editing the script, supplying command-line arguments
or choosing a mode before running it. Detect the actual machine and state;
then ask for the decisions that genuinely remain. The script can use its
own variables and pass normal options to the commands it runs internally.

The examples use Linux shell tools. Select the actual shell and available
tools for each environment.

Keep a real task-specific handoff in its authorised conversation or task
queue. When writing public guidance, construct independent illustrative
examples instead of copying operational context. Use fictitious accounts,
hosts, repositories, paths, identifiers, logs and URLs, and omit details
that identify an infrastructure layout, access arrangements or private
service configuration. An example should establish the general principle,
not document how a particular person's systems are arranged.

## Instructions to give the LLM

~~~text
Prepare commands for me to run in an existing terminal.

1. Explain the purpose, intended result, target machine and account, relevant
   repository or absolute destination path, expected changes and remaining
   work. Give the reason for a consequential step and relevant alternatives.
   Distinguish a diagnostic from a change, and an attempted action from a
   verified result. If you have no access to the target, do not imply that
   you have checked or changed it.

2. Put the complete runnable script in one copyable block in the
   conversation or task card. An identical downloadable file can be offered
   as an optional convenience, not instead of the block. Use the shell I am
   already using, preferably as a parenthesised subshell.
   Use normal shell commands for simple operations rather than generating
   a Python program or forcing Bash. Select another interpreter where it
   genuinely makes the task simpler or safer; say why and check that it is
   available. Do not rely on the caller's current directory or unquoted
   expansions.

   A one-off script must run as pasted. Do not require me to set environment
   variables, pass command-line arguments, edit values in the block, choose
   a mode in advance, or run a separate setup command. Detect the actual
   host, repository, state and applicable preconditions. Use known task
   details inside the block and safely resolve unambiguous choices. If a
   genuine decision remains, show the detected choices and ask in the
   terminal. If the target cannot be established safely, stop and explain.
   Internal variables and the flags passed to tools by the script are fine;
   they do not require any extra input from me. Avoid treating a one-time
   handoff as a general-purpose program with its own command-line interface.
   Keep one-off maintenance scripts in the pasted block or an optional
   identical download. Do not add transient handoff material to a source or
   configuration repository just to transport it to another machine.
   Store persistent configuration and intentionally reusable tools where
   they are maintained as part of the project, not as a side effect of
   delivering one-time instructions.

3. Check the relevant assumptions before changing anything: host, account,
   path, permissions, dependencies, current version/state, intended target
   and required mounted filesystems, as applicable. Check that a required
   mount is actually mounted, not just that its directory exists. Compare
   the observed state with the expected state, not just the exit status of
   the commands used to inspect it. Do not mount an unknown device or
   change mount configuration to make a check pass. Stop with a useful
   message when an assumption fails. A diagnostic can report an unexpected
   state instead. Recheck relevant preconditions immediately before a
   change (including after a confirmation or pause), and check each
   important postcondition before continuing. Handle expected non-zero exit
   statuses explicitly; shell error options alone are not sufficient error
   handling.

4. Keep terminal output in the scrollback. Disable pagers and surprise
   editors, use noninteractive command options and avoid full-screen
   programs unless they are the point of the task. Preserve the user's
   existing shell environment and credentials. Do not change global Git
   identity, authentication helpers, shell startup files or PATH as a
   side effect of an unrelated task. When an operation creates a commit or
   tag in a temporary checkout, check the effective author and committer
   identity there before asking to proceed. If missing, set the known,
   authorised identity using repository-local Git configuration in that
   checkout only. If the identity is unknown or conflicts with the expected
   identity, stop and ask rather than inventing one. Preserve existing signing
   requirements; do not bypass them to make a tag or commit succeed.

5. Run in my ordinary user shell by default, not a root login shell or
   an entirely elevated script. Check whether elevated privileges are actually
   required before asking for sudo. Use sudo only for the individual operations
   which need it. Group necessary privileged work so authentication is normally
   only needed once, but keep the rest unprivileged. Before each privileged
   phase explain exactly which operation needs sudo and why. If the phase
   first needs sudo, sufficient time has elapsed since the previous
   privileged operation, or cached authentication is no longer valid, ask
   the person to confirm they are present and want to proceed before
   prompting for authentication. Do not assume a universal sudo timeout.
   A noninteractive credential check, such as `sudo -n -v`, can detect an
   expired session without producing a password prompt; use `sudo -v`
   after confirmation when authentication needs renewal. Do not silently
   keep credentials alive during a long unprivileged wait. Use the
   controlling terminal for the prompt and normal sudo authentication;
   if none is available, stop safely. Never collect a password. Revalidate
   the expected state after resuming. For protected
   files use an appropriate narrow command such as sudo tee, not an
   unprivileged redirection that happens to follow sudo. Do not elevate
   the whole script just because one command requires it.

6. Use an existing approved scratch location or a securely created
   temporary directory for intermediate files. Do not create arbitrary
   directories in the user's home. Set appropriate permissions for
   sensitive temporary material.
   Keep useful recovery files when needed and clean up only files your
   script actually created.

7. For consequential mutations, present the plan and relevant diff or
   evidence for review. Make any required interactive confirmation explicit
   and put it before the mutation; read from a terminal if input has been
   redirected. Do not bury a deletion, release, deployment or configuration
   replacement in a diagnostic. Do not use a vague review prompt when the
   intended operation and consequences are not known. If a dry run is
   useful, perform it first and show its result, then ask whether to rerun
   without the dry run. Default to no; an unanswered prompt or missing
   terminal must never apply changes. Keep the confirmation in the same
   script rather than requiring an environment variable, an argument change
   or another pasted command. Resolve incidental choices from the observed
   host and state where safe; otherwise prompt in the terminal, not through
   flags or environment variables. If the next step needs a different
   machine, stop and identify that machine and step. If confirmed, rerun
   the same planned operation in apply mode, rechecking the expected state
   and plan first.
   A simulation that failed or a materially changed plan is not approval
   to proceed.

   For every input prompt, state what is being selected, the expected type
   and format, and what the answer will do. Distinguish sources from
   destinations. Discover the valid choices and show readable names or
   paths alongside any required identifiers, with an example answer.
   Resolve an unambiguous safe choice automatically and show it. If a
   decision is needed, ask one clear question rather than requiring me to
   interpret raw inventory. Explain defaults, including what pressing
   Enter or leaving the input empty means. Validate the answer against
   the available choices and explain invalid input before asking again.
   For complex choices, show each option on its own line and end with a
   separate input line stating the exact literal token(s) accepted now.
   Do not include a later confirmation token in a current selection prompt:
   ask for that token only after the corresponding checks have passed.
   Avoid ambiguous punctuation, especially when a token includes symbols.
   Never reinterpret an invalid answer as a default. Before a destructive
   change, show the exact affected sources, destinations and effects, and
   require a separate explicit confirmation that defaults to no.

   For a review-and-merge prompt accept MERGE and MERGED, case-insensitively.
   MERGE authorises the unchanged reviewed PR; MERGED reports an existing
   merge and requests verification only. Independently verify the exact
   reviewed head, merge ancestry or equivalent reviewed content, and current
   relevant paths or tree. If already merged, skip the write. If still open,
   require MERGE; any mismatch or incomplete proof stops for review.

   Use judgement about optional next phases. When a combined merge, release
   and deployment script would genuinely save time for this project and
   change, offer those phases as separate choices, either up front or after
   verifying the preceding phase. Default to stopping after the requested
   work; do not presume MERGE or MERGED authorises a release or deployment.
   Explain each optional phase's target, intended version, effects and
   required checks before asking for explicit consent. Skip any declined phase
   and any later phase that depends on it. Check the actual result of each
   phase before continuing; stop on a mismatch, failure or changed plan and
   report what has already happened. Do not offer unnecessary release or
   deployment work merely because it is possible.
   For a genuinely connected review, merge, release and deployment, prefer
   one copyable script that supports resuming, and one task card. Detect the current
   host, available tools and credentials, and actual remote and local state
   at the beginning of each invocation. A workstation can review and merge,
   monitor and verify the release, then stop before server-only installation.
   Paste the same script on the correct server: verify the already-merged
   revision and existing release, skip completed writes, and ask before
   deploying. If the server has all required access, run the same script
   there once and offer every appropriate stage in order. Do not require
   a flag, environment variable, or separately selected mode to resume.
   When running on a suitable machine, monitor the exact CI run and verify
   its outcome before the next explicitly confirmed phase. If the machine
   is unsuitable or cannot monitor CI, stop and print the direct workflow
   run URL, revision, current status, required host and next step. Do not
   make the person manually look up the workflow or paste a different script.

8. State whether this exact command is safe to rerun after success AND
   after interruption/failure. If not, give the recovery or resume method.
   Check for already-applied changes, active jobs, existing releases or
   partial work. Do not blindly create duplicates. Preserve rollback
   information where appropriate; do not automatically revert over new
   writes. Verify the actual end state, not just a successful command exit.

9. Organise the script into meaningful sections, and print a short
   section heading immediately before each one instead of relying on
   comments that the terminal never displays. Show bounded progress during
   long-running work, including waits, and identify the phase and useful
   evidence if something fails. Keep the terminal readable: redirect
   verbose output to appropriately protected log files, print their paths
   and concise progress or summaries, and preserve the actual command's
   exit status. Do not hide an error in a log or flood the terminal with
   unnecessary noise. Wait for the actual outcome when that is required
   for the next phase; use sensible polling/timeout behaviour and explain
   what an interruption means. When useful, notify me
   with notify-send on a graphical desktop, without relying on it on a
   server. Distinguish success, failure and interruption; do not announce
   success unconditionally at the end or let a notification failure obscure
   the actual result. A queued or running job is not a successful job.

10. Include a recognisable task/card URL or other identifier in the initial
    output when one exists. Finish with a compact report of what was found,
    changed, skipped or remains blocked, including identifiers or links to
    the evidence. Do not log passwords, tokens, signed URLs, secret
    configuration values or arbitrary private file contents. Disable shell
    tracing where sensitive values are handled; return only the necessary
    information through an authorised reporting path.

Use checks proportionate to the operation. Do not make a simple read-only
command into a large framework, or impose unrelated verification steps
without a reason. These are principles, not a mandatory checklist of
code for every handoff. Keep the relevant safety checks and confirmations;
remove unrelated boilerplate and choices the script can resolve itself.
~~~

## A typical terminal script

A diagnostic should be very easy to review and run. Here is an example which
checks a checkout on a particular machine, with no writes to the repository.
The host, account and path below are illustrative. An LLM should fill in
the actual known task details before delivering a real handoff and detect
what it can on the machine; the person should not have to edit the block.
The dirty status is a finding, not an instruction to discard changes.

~~~zsh
(
  set -e -o pipefail
  set +x
  export PAGER=cat SYSTEMD_PAGER=cat GIT_PAGER=cat GH_PAGER=cat
  export EDITOR=cat VISUAL=cat

  print '=== https://example.org/tasks/123 · Checkout status ==='
  die() { print -u2 -- "$*"; exit 1; }

  print '=== Check target ==='
  [[ $(hostname -s) == workstation ]] || die 'Run on workstation.'
  [[ $(id -un) == operator ]] || die 'Run as operator.'
  cd "$HOME/projects/example" || die 'Checkout missing.'
  [[ $(git rev-parse --show-toplevel) == "$PWD" ]] ||
    die 'Not the expected checkout root.'

  print '=== Inspect checkout ==='
  git rev-parse HEAD
  git --no-optional-locks status --short --branch
  print 'PASS: inspected checkout; no repository changes.'
)
~~~

The purpose of the parentheses is to keep the options, variables and current
directory local to the command, leaving the person's interactive shell unchanged
when it finishes. A script that uses Zsh syntax should be labelled as such. If the
actual shell is Bash, generate Bash syntax instead. See
[Shell startup files](/blog/post/2026/062-shell-startup-files/) for more on shell
environments. Disable or avoid any editor invocation explicitly; setting
`EDITOR=cat` is not a substitute for supplying a required message.

Do not run an example unchanged on a real system. For a diagnostic that needs
root to read one protected file, check whether the current account can read
it first. If a later command must write to a protected directory, reading it
successfully does not mean that it is writable. Privilege requirements should
follow the individual operation, not the kind of machine. When a script
runs unattended for a while, it should not suddenly show an unexplained
password prompt. Print the operation and why it needs privilege, explicitly
ask the person to confirm they are present, then let sudo authenticate
normally. Check the target and expected state again after any such pause.

A system upgrade is an example where a directory can exist without the
expected filesystem being mounted. If a kernel or bootloader update needs a
separate boot or EFI filesystem, first verify the intended mount from the
machine's actual configuration. A failed check is something to report, not an
invitation to guess a device or mount it automatically.

A read-only preflight can sometimes answer the whole question. There is no
reason to ask for a confirmation to continue to a write which is no longer
necessary.

When a command supports a genuine dry run, use it to preview the intended
changes. If the preview succeeds, print its summary and ask, for example,
`Rerun without the dry run and apply these changes? [y/N]` in the same
script. On a positive response, repeat any necessary checks and execute the
reviewed plan; if state or planned changes differ, stop for a fresh review.
No response, no terminal, refusal or an unsuccessful dry run means no
changes. A read-only preview is not a successful application of changes.

For a long build or upgrade, print headings such as `=== Sync repositories ===`
and `=== Verify installed packages ===` before starting each phase. Print the
location of any detailed log and a concise periodic progress message while
waiting. A failed phase should report its name, command outcome and relevant
log path, with a short safe excerpt where useful. Do not suppress the
failure or print every routine build line. Protect logs containing private
data and avoid capturing secrets in the first place.

## Input prompts

For example, a one-time package upgrade should not require the person to
download a script and discover separate modes for checking, preparing and
installing, set a release-version environment variable or supply an
installation argument. Give one runnable block. Detect the machine,
installed version and candidate package, skip work that is already done,
show the preview and ask in the same block whether to install. If the
script cannot safely determine the intended package, display the valid
choices and ask which one; do not guess. If the next step requires a server
rather than the current workstation, identify the server and stop. Offer
the same block as a file if useful. A proportionate script is easier to
inspect; this is not a reason to omit the target checks or the separate
confirmation before a consequential change.

A prompt such as `Select IDs:` does not say whether the identifiers belong
to the sources or the destination. If the destination is already known,
show it separately and ask for the source selection. For
example, a staging script could display the following (illustrative paths
and identifiers, not commands):

~~~text
Destination (already selected): /mnt/example-target

Available source snapshots:
  1  /mnt/example-source/snapshot-a
  2  /mnt/example-source/snapshot-b

Which SOURCE snapshots should be copied to the destination?
Enter space-separated numbers (e.g. 1 2), or Enter to cancel:
~~~

If the person enters the destination name rather than source numbers, explain
the distinction and display the choices again without applying any changes.
If a safe source selection is unambiguous, show the resolved source instead
of requesting a redundant answer. If staging would overwrite or remove
anything, describe exactly what and require a separate explicit confirmation;
selecting a source is not permission to delete or overwrite a destination.

A long single-line choice prompt can also make a later confirmation token
look like the answer to the current question. Split the steps:

~~~text
Select the operation:
  1  Check service readiness (no service change).
  2  Prepare a rollback plan for review (no service change).
  0  Cancel (same as pressing Enter).

Type 1, 2 or 0, then press Enter [default: 0]:
~~~

Only if readiness has actually passed and the person is reviewing the
activation should the script present a second prompt, for example:

~~~text
Readiness passed. The reviewed operation will interrupt the service.
Type exactly APPLY (uppercase) to proceed; press Enter to cancel:
~~~

Keep the next-stage confirmation token out of the selection prompt.
The same pattern applies to rollback, disk writes and release actions.
When input is invalid, repeat the current menu and its permitted tokens,
not the previous diagnostic or the next confirmation.

## Rerunning a script

There are different degrees of rerun safety. Checking the same version again
should not produce another release. Replacing an unchanged managed file might
be harmless, but repeating an append would produce duplicate entries.
Starting a workflow might return before it has even appeared in the remote
job listing.

The important question is **which steps already succeeded?** A release script
could be interrupted after the tag was created but before the release was
published. A deployment could stop after a service was taken offline and
before its replacement was verified. In either case the script should
inspect the actual state and resume from the appropriate phase, or stop with
specific instructions for recovery.

A one-line test such as `cmp -s expected.conf current.conf` is useful when
both files exist and can be read: matching means there is nothing to replace.
A failed comparison is not a licence to overwrite a missing, unreadable or
unexpected user-managed configuration. Check those conditions separately.
Do not remove a backup simply to make the next invocation work.

## Repository and release operations

When the operation is a merge, identify the repository, PR, reviewed diff
and exact head revision. Recheck the relevant base and evidence immediately
before the merge. If a relevant dependency changed, stop and revalidate it.
If a disjoint change landed in the meantime, do not require a full set of
unrelated tests purely because the base revision changed; verify the new
merge result as appropriate. A head guard is useful for preventing a
concurrent change to the PR from being merged without review.

A new temporary Git checkout does not inherit repository-local identity
configuration from the person's existing checkout. Before any operation
that may need identity, including a tag created with configured signing,
check it with `git -C "$checkout" var GIT_AUTHOR_IDENT` and
`git -C "$checkout" var GIT_COMMITTER_IDENT`. When the intended identity
is already known and authorised, set missing values with
`git -C "$checkout" config --local user.name "$author_name"` and
`git -C "$checkout" config --local user.email "$author_email"` in the
verified temporary checkout. Recheck both effective identities; inherited
or environment overrides can still differ. Do not use `--global`, change
signing policy or overwrite the configuration of an existing workstation
checkout. Stop before a write if the identity is unknown or wrong. The
person should not discover this problem after confirming the release.

A review-and-merge script should accept both `MERGE` and `MERGED`
(case-insensitive). Explain the choices at the prompt: `MERGE` authorises
the reviewed merge now; `MERGED` reports that I have already merged the PR,
for example in the browser, and requests verification only. Enter or any
other answer must not merge anything. Independently verify the repository,
PR number, exact reviewed head, and the provider's merge receipt against the
recorded base and resulting commit ancestry (or the equivalent reviewed
content for a squash or rebase merge). Check the current relevant paths or
tree against that verified result; unrelated intervening changes are not
automatically a failure. If the exact PR is already merged and these checks
pass, skip the merge and any duplicate write, report the verified result,
and continue only with any separately authorised remaining steps.

If the PR is still open and unchanged, require an explicit `MERGE`
before merging; a `MERGED` response does not authorise a merge that has
not happened. Recheck the reviewed head, relevant base and required
evidence immediately before applying it. If another process merges the PR
while the script is waiting, verify that exact result instead of trying to
merge it again. On any mismatch, incomplete evidence or unexpected relevant
change, stop and explain what must be reviewed. A reported merge is not proof
of a subsequent release, deployment or installation.

For projects where successive operations are useful, a single script can
offer a **conditional merge, release and deployment** instead of requiring
another pasted command for each stage. This is a judgement call, not a rule
that every merge needs a release or deployment. Discuss whether the change
is ready for delivery, whether it makes sense to batch more work in one
release, and whether a deployment is wanted. Include only appropriate
stages and make each optional beyond the requested task. Where a change
spans a workstation and server, make the same script runnable on either.
It should detect which stages are already verified, which are possible on
this host, and which need the other host. Do not depend on a temporary file
or remembered variables from the previous machine; verify the real PR,
release, artifact identity and deployed state instead. A previously
verified merge or release is reported and skipped, not offered again.
On the intended server, complete the entire sequence in one invocation if
it has the required access and the person confirms each remaining stage.
On the workstation, complete the eligible stages and give the server name,
exact status and same-script resume instructions.

For example, an interactive script could offer the following decisions
at their appropriate checkpoints (illustrative prompts, not commands):

~~~text
Review completed for the displayed PR and exact revision.
MERGE: apply the reviewed merge. MERGED: verify an existing merge.
Enter: stop without merging.

[After independently verifying the merge]
Release the displayed revision using the displayed release procedure?
Release or finish [default: finish]

[Release CI started: display the exact workflow run URL and revision.]
[Correct machine with access: monitor CI to completion and verify artifacts.]
[Otherwise: stop and return the run URL/status to the requesting LLM.]

[After independently verifying a successful release]
Deploy the verified release to the displayed target, using the displayed
deployment and recovery plan?
Deploy or finish [default: finish]
~~~

It can also ask about optional scope at the beginning, provided the choices
make the separate authorisations clear and describe the actual planned
revision, version, target and effects. A later materially changed plan
requires fresh review. Neither `MERGE` nor `MERGED` implies permission for
release or deployment, and permission to release does not imply permission
to deploy. A verified existing release can be reused instead of creating
another one; a deployment is a distinct state to verify. Declining an
optional stage stops dependent stages, but need not undo verified work.

For release operations, check that the intended tag, workflow dispatch,
release and artifacts are associated with the expected revision. Print the
actual CI run URL as soon as it is identified. If the script is running on
an appropriate machine with the required access and tools, monitor that run
through its result. For example, this command belongs *inside* the larger
script, after it has discovered the exact run ID and verified repository.
The person does not have to set these variables or pass any arguments to
the handoff script:

~~~sh
GH_PAGER=cat gh run watch "$run_id" --repo "$repo" --exit-status
~~~

Verify successful artifacts, then ask whether to
deploy and continue in the same script only if explicitly authorised. If the
machine cannot safely monitor or perform the next stage, stop with the exact
run URL, revision, last known status and next required step. The requesting
LLM can monitor CI and prepare the next action without asking the person to
find the run manually. Do not treat a running workflow as success.
For deployment, check the exact target, current version, prerequisites,
backup or recovery plan where necessary, and the resulting version and
health. If a phase fails or is interrupted, report the last verified phase
and how to resume without duplicating completed operations. The exact
release process is described separately in the [CI/CD guidance](/blog/guidance/ci-cd/) and
[PR forests and merge order](/blog/post/2026/061-pr-forests-and-merge-order/).
The terminal script should use that process rather than invent another.

## Returning results to a work queue

The output can be returned to a task card instead of the original chat
conversation. Including the task URL in the script output makes the result
self-identifying. Where a task queue provides an authenticated reporting
interface or an authorised upload URL, the script can collect a receipt.
A generic script should not assume those facilities exist.

For a job that grants a time-limited upload URL, use its actual expiry,
not an unrelated short timeout. Check the actual expiration against the
current time before attempting the upload, and obtain a fresh authorised URL if
needed. Do not send credentials or the URL itself as part of the uploaded
logs. Retain the local result if uploading fails. Retrying a reporting step
must not rerun the original operation unnecessarily; use the job identifier
or receipt to prevent duplicate posts and verify acceptance.

The terminal output should still report what happened. A successful upload
is not proof of a successful deployment, and a successful deployment does
not depend on the reporting service being available.

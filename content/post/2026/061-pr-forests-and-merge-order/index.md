---
title: "PR Forests: Issue Ownership, Dependency Branches and Action Tables"
date: 2026-12-07T12:30:00+11:00
draft: false
guidance: ["agent-management"]
tags: ["agents", "git", "github", "pull-requests", "workflow", "architecture", "testing"]
categories: ["Software Development", "LLM Instructions", "Automation"]
discussion: "https://github.com/arran4/blog/discussions/314"
---

<!-- cspell:words DAG retarget retargeted retargeting worktree worktrees workstream workstreams dogfood Antigravity -->

When I have a substantial repository change to make, I want to review and merge useful pieces independently, without resolving the same conflict several times. I also want coding agents to make progress without waiting for me to merge every prerequisite.

I call this arrangement a **PR forest**. It is a practical application of the dependency tree in my [unified AI-assisted repository development process](/blog/post/2026/059-ai-assisted-repository-process/), not another competing process.

A forest may contain independent roots, stacked branches and an integration branch that depends on several siblings. Strictly speaking, this can be a directed acyclic graph (DAG), not just a collection of trees.

## Optimise the cost of development and review

A PR forest is a strategy, not a requirement that every change be represented by a particular tree shape. Make changes independent **as much as possible**, without manufacturing independence or introducing unnecessary architecture. The objectives, which sometimes compete, are:

- Minimise the amount of code I need to review more than once.
- Minimise conflicts, repeated conflict resolution and the need to reassess an already reviewed change.
- Keep the dependency graph accurate and allow independent work to progress in parallel.
- Deliver cohesive, independently useful changes to the default branch.

Consider the total cost of a proposed forest, including the time spent managing branches, waiting on prerequisites, running tests and reviewing the integration. For example, a large number of small independent PRs touching the same central registration file may cost more than one coherent PR. Conversely, serialising unrelated changes simply because they happen to be in the same project unnecessarily reduces parallelism.

A conflict is not always a reason to stack two branches. Independent additions to the same file can be reconciled once when useful; competing changes to the same behaviour may warrant a common prerequisite or consolidated implementation. If repeated changes to the same interface are likely, agree on that interface and give it an owner first. The resulting structure should follow the actual work, not an arbitrary maximum number of files, lines, commits or children.

## Issues describe requirements; PRs deliver changes

My general guideline is:

- Each issue has one accountable resolving PR.
- Each PR resolves one or more issues.
- Prefer larger, coherent PRs with little overlap over an artificially fine-grained collection of PRs.

These are guidelines, not hard rules. An issue may require preparatory changes in other PRs. Those PRs can reference it without claiming to resolve it. Assign the eventual closing PR according to where the full acceptance criteria can be verified.

The goal prompt describes the campaign: architecture, boundaries, desired outcome, safety constraints and verification strategy. Issues contain more specific requirements, acceptance criteria and implementation boundaries. Duplicate significant requirements between them as far as practical, with more detail in the issue.

This duplication is intentional. A coding agent should understand what it owns by reading an issue; a coordinating agent should understand how the pieces fit together by reading the goal prompt. Reconcile changed requirements in both places.

## Choosing branches

Start by identifying the providers other changes need. A shared database interface, request runtime or test harness might warrant its own PR. Several related page handlers may belong in one substantial module PR rather than four nearly identical changes.

For example:

```text
main
├── #101 independent build
│   └── #102 shared platform
│       ├── #103 application runtime
│       │   ├── #105 module A
│       │   └── #106 module B
│       └── #104 migration tools
└── #100 backup tooling

#107 integration: based on #103, incorporates #104–#106
#108 deployment: based on #107
```

The PR numbers are illustrative, not references to a real repository.

Branch from the provider when a consumer needs its unmerged changes to build or test. Branch from the default branch when work is genuinely independent. Use separate worktrees so concurrent work does not overwrite another branch's changes. Give shared interfaces, build registration files, migration sequences and test helpers an accountable owner. Changes to a provider belong with that provider rather than being copied into every consumer.

Where appropriate, use component-specific build registration files to reduce contention on central build files. Do not introduce an extension mechanism solely to avoid a trivial conflict. The objective is coherent architecture and reduced overlap, not zero shared files at any cost.

### The current PR base is not the final merge target

A dependency graph must exist in GitHub itself, not just in a branch diagram or an action table. For an open provider PR and its dependent consumer, distinguish three things:

- **Branch ancestry:** the consumer branch contains the provider's required commits.
- **Current review base:** the consumer PR targets the provider's head branch, so the reviewer sees only the consumer's contribution.
- **Final merge target:** normally the default branch, after the provider has landed and the consumer has been retargeted.

For a simple two-PR stack, while both PRs are open:

| PR | Head | Correct current base | Incorrect current base | Final target |
| --- | --- | --- | --- | --- |
| Provider | `feature/provider` | `main` | — | `main` |
| Consumer | `feature/consumer` | `feature/provider` | `main` | `main` |

A third PR that inherits the consumer's work targets `feature/consumer`, not the root provider or `main`. Independent roots still target `main`. A semantic dependency without inherited changes may legitimately have a different review base; record that dependency separately.

A linear list of main-targeted PRs that contain their predecessors is **not a correctly configured PR forest**, even if the branches were created in dependency order, the proposed merge order is correct, and all checks pass. It exposes the provider's changes in every descendant's review. The aim is to avoid requiring the maintainer to synchronise branches merely to see the intended change.

### Don't avoid stacking by copying the prerequisite

An agent trying to avoid stacked PRs can make dependent changes look independent: it branches from or copies an unmerged prerequisite, then opens every PR against `main`. The PRs now have the same target, but the work still depends on that prerequisite. This is a review-base problem, not a problem with sharing Git history.

Take a simple chain: P adds an interface and A uses it. While P is unmerged, GitHub shows P and A together in the `A → main` diff, so a reviewer who already reviewed `P → main` sees P again. GitHub's [three-dot comparison](https://docs.github.com/en/pull-requests/reference/branches#three-dot-and-two-dot-git-diff-comparisons) compares the head with its merge base with the selected target. Here that's the original common commit on `main`; GitHub does not subtract work from an open PR. Target A at P's branch to show only A. If A actually works without P, leave it independent and target `main`.

The same effect compounds when two features, A and B, are developed from the same unmerged prerequisite P. In this example both inherit the exact same commit P.

```text
M (main)
└── P (common prerequisite)
    ├── A (feature A)
    └── B (feature B)
```

Suppose P adds 30 lines, A adds 20 different lines and B adds 15. With no overlap other than P, the two main-targeted diffs contain 50 and 45 added lines; the 30 prerequisite lines appear twice. If P gets its own PR targeting main, A and B can both target P's branch. The three reviews contain 30, 20 and 15 added lines respectively. The same 65 unique added lines are presented without the additional 30 lines of repeated review. These counts illustrate the diff, not a measurement of review effort.

| PR arrangement | Visible changes |
| --- | --- |
| A → main | P and A |
| B → main | P and B |
| P → main, A → P, B → P | P, A and B in their respective PRs |

Do not make A target B just to conceal the common commits when A does not depend on B. That creates an artificial dependency and could give a reviewer the wrong idea of the merge destination. The natural arrangement is a common provider with two independently reviewable children. If P is already part of a separate open PR, reuse that PR rather than creating another one.

The example can be inspected without changing any branches:

```sh
git merge-base main feature/a
git merge-base main feature/b
git diff main...feature/a
git diff main...feature/b

git diff feature/provider...feature/a
git diff feature/provider...feature/b
```

An identical patch applied as two different commits is not the same as a shared commit. After cherry-picking, rebasing or squash-merging, compare the actual remaining diff and verify the intended changes rather than relying on commit subjects or file counts. When the provider changes, propagate the correct version to consumers and recheck their diffs and integration tests. When a provider reaches main, verify that its work is no longer shown as a consumer's contribution.

### Dependencies, overlap and merge order

Keep the distinctions explicit when planning the forest:

| Relationship | Preferred response |
| --- | --- |
| Independent and little overlap | Separate roots targeting main; review in an order that makes useful work available early. |
| Shared unmerged implementation | Extract or reuse the actual provider; target it from each consumer. |
| Requires a future release or agreed interface, but no inherited commits | Record the semantic dependency without unnecessarily stacking Git branches. |
| Overlapping changes with repeated conflict risk | Consider a cohesive combined PR, a shared preparation PR, or a genuine dependency stack; weigh delay and review cost. |
| Competing implementations of the same requirement | Identify alternatives explicitly; choose one or deliberately combine the useful parts. Do not merge both merely because each passes CI. |

Refresh branches at useful points, especially as they become eligible for review or merge. Where several planned merges will touch the same area, it may be cheaper to reconcile the next eligible branch after its predecessors land than to resolve every sibling against each intermediate version of main. Independent work need not wait for that sequence. Always verify the live head, remaining diff and applicable checks; mergeability alone does not establish functional compatibility.

### CI must accommodate the forest

Before opening a stack, inspect workflow triggers and job-level conditions for the proposed PR bases. A `pull_request` workflow limited to `main` or `master` can leave dependent PRs unchecked. Where suitable, allow PR validation on dependency branches and ensure that relevant checks rerun when a PR is retargeted. Keep release, deployment and privileged jobs restricted to their intended events and refs; do not switch to a more privileged event simply to get a check running.

If this requires CI changes, make them a small prerequisite PR and stack the dependent work on it when appropriate. If hosted checks cannot run yet, record that limitation and verify locally or through an approved branch-specific run where possible. **Never retarget a dependent PR to the default branch merely to trigger CI.** A missing check is a validation blocker, not permission to flatten the forest.

### Draft status is not a dependency or CI signal

Use draft for work that is intentionally incomplete: implementation remains, an unresolved design decision prevents completion, or the author still has substantive changes to make. A complete dependent PR should be non-draft and target its immediate provider. Waiting for that provider to merge, waiting for ordinary review, or waiting for CI to finish is not a reason to keep it in draft.

The ready-for-review flag says the author considers the change complete. It does not say that CI passed or that the PR can merge. Wait to request the maintainer's review until the applicable checks pass on the exact head and the incremental diff is reviewable. If those checks do not run on the provider branch, record the missing validation and fix the workflow separately; keep the real review base.

### Verify the actual forest before presenting the action table

The coordinating agent should check each open PR's live head and base, compare the remaining changed files and diff against the immediate provider, and verify that inherited provider commits are not presented as the consumer's work. For example:

```bash
gh pr view 102 --json baseRefName,headRefName,headRefOid
gh pr diff 102
```

A correctly named branch or a green workflow is not evidence that the review base is correct. Check the actual dependency edges, not just their proposed names. Keep the full base and dependency record in the management plan, and correct wrong bases before offering review actions. The action table describes the next eligible human actions; it must not determine how PRs are opened or override their real dependencies.

After a provider merges, confirm its reviewed head is contained in the default branch, retarget its direct consumers to that branch when appropriate, and check their new incremental diffs and CI. If the provider was squash-merged or rebased, reconcile rewritten commits before presenting the child for merge. Never delete or retarget unrelated open branches to force the sequence.

## Action tables: the next executable actions

The graph describes dependencies; an **action table** tells me what to do next. It is a compact, ordered queue of actions that I can perform or invoke now, not a display of the whole dependency graph or a campaign status report. Merging is only one kind of action. A question, coding-agent run, CI run, release, manual test or dogfood review may be the next useful step.

The coordinating LLM should inspect live issues, PRs, actual bases, head commits, review readiness, conflicts, CI results, repository permissions and release dependencies before constructing the queue. Keep the complete dependency plan and evidence available to management, but expose only the information needed to execute the current actions. Do not make me navigate a list of blocked work to find an independent branch that is ready now.

Use the maintainer's perspective. Include only actions I personally perform, explicitly approve, or initiate. An open issue is a requirement, not a human action: investigate it, explain the evidence and ask focused questions outside the table. Once I approve a defined implementation, an actual agent invocation or review may enter the queue. Do not use a row merely to ask me to tell the coordinating LLM to do routine management work. Checking ordinary automatic CI, resolving issues through closing keywords, refreshing statuses, reviewing evidence, and updating trackers belong to the coordinating LLM or automation. Show their results or blockers in the relevant review instructions, not as separate actions unless I genuinely need to intervene. For example, a manual workflow approval is an action; checking that an automatic workflow completed is not.

### What goes into the table

Use four columns by default, in this order:

| Field | Meaning |
| --- | --- |
| ID / Action | A stable action identifier and an imperative action, such as Review & merge, Run agent, Ask, Test, Review release or Release. The action is something I can perform or invoke; an extra owner column is unnecessary. |
| Where | The repository or other destination, with a direct link to the PR, issue, run, release, prompt or conversation as applicable. |
| If blocked, go to | The next independent executable action by ID, or an instruction to refresh the table and reassess. |
| Review / what to do | The purpose, review focus, useful evidence and specific command or instructions where needed. Keep this last and give it the most space. |

Ready actions are the default, not a separate status column. Omit completed actions from the next refreshed queue; a short struck-through entry is acceptable during an immediate update if it helps maintain continuity. Do not repeat completed work as permanent rows.

Order the executable actions to minimize conflicts and repeated review. Prefer actions that unlock useful dependent work. Put independent ready roots ahead of blocked descendants, even if they belong to a different repository or tree. Include a sequence of immediately executable reviews and merges when its earlier successful steps are sufficient to make the following ones eligible. Recheck eligibility before executing each step. If new information, CI, a prerequisite release or another decision is required, stop that branch of the queue and refresh it when the condition changes.

Record the full dependency graph, actual bases, merge targets, PR readiness, CI state and release requirements in the underlying management plan. A separate base, owner, state or prerequisite column is usually unnecessary in the human-facing queue. Include a dependency or exact ref in the review instructions only when it materially changes what I need to do. Link relevant CI evidence instead of repeating an entire job matrix. A green run does not replace review or approval; missing or failed checks must not be concealed. A ready-for-review child is not necessarily eligible to merge.

For longer campaigns, put a brief current-position summary, significant blockers and the conditions that unlock the next wave outside the table. A separate pending-work summary is useful when it prevents important tasks from being forgotten. Keep it concise; do not duplicate the entire forest.

Maintain a separate downstream dependency scorecard for libraries and generators: consumer, tracking issue, minimum useful published version or still-missing capability, adoption status and evidence. Distinguish upstream unblocked, migration started, consumer verified, and still blocked. Retain relevant downstream entries after their release gate clears, until actual adoption is verified. Do not turn the whole portfolio of upgrades into a maintainer action queue. Include only a concrete downstream invocation or decision that the current campaign actually requires or the maintainer is about to initiate. Keep unrelated repository review actions in their own context. The complete management plan is not itself the action table.

### Example: the ready portion of a forest

The following example uses the illustrative PR forest above. The numbers are not live GitHub references. Assume #100 and #101 are independently ready, while #102 still needs its provider to land and its CI to be checked.

| ID / Action | Where | If blocked, go to | Review / what to do |
| --- | --- | --- | --- |
| A01 Review & merge | #101 | A02 | Review independent build tooling and its checks; merge into main. |
| A02 Review & merge | #100 | A03 if eligible; otherwise refresh | Review independent backup tooling; merge into main. |

After A01 succeeds, refresh the actual base and remaining diff of #102. If #102 is ready, the next queue might be:

| ID / Action | Where | If blocked, go to | Review / what to do |
| --- | --- | --- | --- |
| A02 Review & merge | #100 | A03 | Review independent backup tooling; merge into main. |
| A03 Review & merge | #102 | Refresh | Confirm retargeting to main and current CI, review the shared platform and merge. |

A04 (runtime #103), A05 (migration #104), and their descendants remain in the management plan until eligible. The integration PR #107 must eventually account for #104–#106 as well as its current base #103. GitHub's single base does not express every semantic dependency. A sibling with disjoint files may still depend on an agreed interface or data format.

If a review fails, jump to the named independent action. Do not treat the jump as permission to bypass dependencies or change the merge destination. If the named action is no longer eligible, refresh rather than guessing. Keep stable IDs for unfinished actions across refreshes; do not renumber existing actions just because completed rows disappear. Add new corrective actions with new IDs when needed.

An action table is not limited to PRs. As the campaign progresses, add review, agent invocation, manual main testing, dogfood, release and post-release verification rows when they become actionable. A useful intermediate release does not need to wait for unrelated trees. If an action is blocked on a new decision or an unavailable test, preserve it in the management plan and show a concise blocker or a concrete action to resolve it.

### Manual testing and dogfood reviews are different actions

My usual preference is to manually test **merged main**, at useful milestones, rather than check out and build every individual PR. This is distinct from reviewing PR code and automated evidence before approving a merge. A manual main test is a deliberate, bounded check: specify the build/run command, exact ref, scenario to exercise, expected result and where to report observations. Add these rows wherever a meaningful subset of the forest becomes usable, not just at the end.

Occasionally I need to test the code in a PR itself, for example when a risky UI change, bug fix, migration or incompatible change needs direct evidence before merge. Make that an explicit pre-merge action and identify the exact PR head. Keep it separate from the normal main-branch test. State whether the PR must wait for the result or whether the test is optional.

A **dogfood review** is a broader evaluation through actual use of the application, often on main after a useful group of PRs has merged. It may uncover usability, missing functionality or changed requirements that a prescribed manual test would not. Give it a concrete milestone, the build or release being used, the aspects to review and a route back to questions, issue updates or implementation. It need not wait for every planned PR or a public release.

The table should also contain ordinary code review and any required build, deploy, run or manual verification as separate actions when they require a human decision or materially affect the order. Do not conflate a successful test, a completed dogfood review and permission to merge.

### Questions, runs and releases

Research and issue triage produce focused questions in the response, outside the action table. Explain the concrete problem, evidence, relevant alternatives and recommendation before asking me to decide. Do not substitute a row linking an issue for a real question, or require me to initiate routine issue research. Reconcile accepted answers with the relevant issue and implementation prompt. Independent work can continue while a decision is pending.

An agent row identifies the task, chosen agent (Agy, Codex or another coding agent), existing PR/branch or issue, the prompt or continuation instructions, and the required return evidence. Use distinct rows for dispatching work and reviewing its result when that handoff matters. A run row identifies the actual workflow or command, ref, run link if available and expected result. Include an agent or CI run as an action only when I need to launch, resume, approve, or otherwise intervene in it. Automatic runs and their outcomes are evidence rather than additional rows. Distinguish pending, failed, unavailable and passed, and never report an unobserved result as completed. If quota or another external dependency blocks one run, show the resumption condition and continue independent work where appropriate.

Release rows are real actions, not implied consequences of merging. Include the release decision, required verification, target commit and tag, publication and post-release checks where applicable. A release can occur at a useful intermediate milestone if its prerequisites are satisfied. Keep approval boundaries explicit: an action table is a plan, not permission to execute every mutation it lists.

Refresh the queue from live state after a merge, retarget, new finding, agent result or release. Preserve action IDs, remove completed rows and track skipped or blocked work in the management plan. Show the next executable actions in the next management response so I can continue without reconstructing the schedule.

## Integrating the forest

When a forest has already been verified through ordinary merges of the exact provider commits, I prefer ordinary merge commits throughout that forest. Squashing or rebasing upstream changes can change their identities and make a downstream PR appear to contain work that has already landed.

### Merge into main by default, not into the provider

The order matters because review is work. If I review a platform PR and merge it into another feature branch rather than into `main`, the later PR that brings that feature branch into `main` can include the already-reviewed platform changes again. Repeated branch-to-branch merges can accumulate overlapping diffs, making me review the same implementation several times. A chain of dependencies can make that cost grow substantially.

The normal merge order is therefore a **to-main order**, not a list of instructions to merge each PR into its current base. A stacked base is useful during development and review, but is not permission to merge into that branch. The prerequisite must reach `main` first. The next PR must then target `main` and show its own remaining contribution.

For example, in the illustrative forest above, merge #101 into `main`, then #102 into `main`, then #103 into `main`. Do not merge #102 into #101 or #103 into #102. This is what allows each review to remain focused on the change it owns.

GitHub automatically retargets open PRs in the same repository that depend on a merged PR's head branch when that head branch is deleted: their new base is the base of the merged PR. See [GitHub's documented merge and branch deletion behaviour](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/merging-a-pull-request). The normal sequence is:

1. Review and merge the prerequisite into `main` using the agreed merge method.
2. Confirm its commits are present in `main`, then delete the merged source branch when it is safe to do so. GitHub may already have done this if automatic branch deletion is enabled.
3. Refresh the dependent PR and confirm GitHub has changed its base to `main`. If the branch must be retained or retargeting did not occur, change the base explicitly.
4. Review the remaining diff and merge the dependent PR into `main` only after its prerequisites are satisfied.

Closing a PR without merging it is not a substitute for this sequence. Nor is a green merge button proof of the correct target. If a PR still targets another feature branch, stop and reassess rather than clicking merge.

### Repository settings that make the forest work

Check **Settings → General → Pull Requests** before starting a forest. The settings are operational prerequisites, not cosmetic preferences.

| GitHub setting | Recommended state for a to-main forest | Reason |
| --- | --- | --- |
| Allow merge commits | Enabled | Retains the exact reviewed provider commits in the default branch. |
| Allow squash merging | Optional; do not use for an ancestry-dependent forest | Replaces the original commits with a new commit, which can enlarge downstream diffs. Disable if an exclusive merge-commit policy is wanted. |
| Allow rebase merging | Optional; do not use for an ancestry-dependent forest | Rewrites commit identities. Disable if an exclusive merge-commit policy is wanted. |
| Automatically delete head branches | Enabled for ordinary merged provider branches | Deleting a merged provider branch triggers GitHub's automatic retargeting of same-repository dependent PRs. |
| Always suggest updating pull request branches | Optional | Makes updating a stale branch available; does not itself retarget the PR. |
| Allow auto-merge | Optional, normally disabled in a human-controlled forest | Does not enforce the dependency order or correct base. Do not use it as a substitute for merge approval. |

If the repository requires linear history or otherwise prohibits merge commits, this particular ancestry-preserving merge strategy cannot be applied unchanged. Resolve that policy conflict before proceeding.

Inspect these settings rather than assuming all repositories have the same configuration. With automatic branch deletion disabled, manually delete the merged provider branch when safe or explicitly retarget its consumers. Always confirm the displayed base immediately before merging. A deliberately retained release or integration branch is a separate case, and its lifetime must be part of the plan.

### Explicit exception: a deliberate integration or release branch

There are legitimate cases where I intend several changes to reach `main` as one unit: a major feature branch, a coordinated release or an incompatible transition that must not land incrementally. In that case, reviewing individual contributions against the integration branch and then reviewing the combined result can be worthwhile. Some repeated review is the price of checking the complete change at its actual publication boundary.

That is a different merge strategy and must be stated explicitly in the goal prompt, relevant issues, PR descriptions and action table. Name the integration target, explain why incremental merges to `main` are inappropriate, and identify the final PR that brings the complete change into `main`. Do not infer this exception merely because PRs are stacked. In the absence of an expressly agreed exception, the merge plan must be a to-main order.

An integration branch may already contain normal merges of sibling PRs. Once those siblings are merged into the default branch, their exact heads should be ancestors of that branch. Retarget the integration PR and inspect its remaining diff. It should contain integration work, not a second copy of every module. If it does not, stop and investigate.

A successful branch-local test is evidence about that branch, not proof that the combined default branch is correct. Recheck the final merged checkout with the relevant local test matrix and integration or deployment scenarios. Distinguish actual failures from unavailable hosted CI capacity. Record excluded checks rather than claiming they passed.

## Retirement is another dependency gate

Sometimes a forest replaces an old repository or service. Copying its source into a replacement does not make the original disposable.

Track explicit retirement milestones in the management plan and add the corresponding actions to the queue as they become eligible:

| Milestone | Permitted action after verification |
| --- | --- |
| Replacement no longer depends on the original | Stop using the old repository as a build dependency; retain it |
| Required work and issue dispositions are integrated | Freeze further development in the old repository |
| Historical references, metadata, assets and durable backups are verified | Request approval to archive the old repository |
| Archive recovery is tested and remaining consumers are ruled out | Request separate approval for permanent deletion |

Archiving and deleting are different decisions. Neither is an automatic consequence of merging a PR. Consider the effects of pushing historical branches and tags, including workflows defined in old commits. Do not rewrite history merely to suppress those workflows. Record and restore temporary automation settings as part of an explicitly approved preservation operation.

## Instructions for a coordinating agent

When asked to plan or review a PR forest:

1. Inspect current issues, PR heads, actual bases, merge state and repository instructions.
2. Reconcile the goal prompt and issue acceptance criteria. Identify the accountable closing PR for each issue, allowing several issues per PR.
3. Propose cohesive branches with disjoint ownership as much as possible. Evaluate review duplication, conflict risk and unnecessary serialisation; record the trade-offs when a less independent arrangement is preferable. Record provider branches and additional dependencies. Open dependent PRs against their immediate unmerged provider branch; verify actual base and incremental diff independently of the eventual merge order. Never flatten a stack to satisfy CI.
4. Reuse existing work rather than creating competing PRs. Confirm exact head commits, distinguish agent-reported tests from independently observed evidence, and reserve draft status for unfinished author work.
5. Validate the live forest and CI applicability before presenting one compact, dependency-aware queue of executable next actions using ID / Action, Where, If blocked, go to, and Review / what to do. Link relevant PRs and evidence. Keep the complete dependency plan, state and prerequisites behind the queue; surface only material review instructions and separate concise blockers. Include coding-agent handoffs, tests, reviews, releases and retirement decisions only when the maintainer must act, initiate or approve them. Ask researched design questions separately; track open issues, automated checks and downstream adoption outside the queue.
6. Default to a to-main merge order that avoids reviewing the same changes repeatedly. The eventual target does not set the initial review base; retarget only after the provider's required work reaches main. Identify current bases separately from final merge targets. After merging a provider into main, delete its merged branch when safe and verify dependent PRs were retargeted. Explicitly identify and justify any deliberate feature or release integration branch exception. Stop if the actual destination is wrong.
7. Refresh the queue from live evidence after actions complete or fail. Preserve action IDs; remove completed rows and keep skipped or blocked requirements in the management plan, with a short separate summary when useful. Put eligible independent actions before waiting descendants. Preserve useful intermediate manual main and dogfood milestones, final integrated verification, and explicit release and retirement gates.
8. Do not interpret a merge recommendation or successful test report as permission to merge, publish, archive or delete.

The aim is to maintain momentum without making the human reviewer reconstruct the dependency graph every time a PR is blocked. The unit of review should be a coherent change, and the unit of completion should be a verified requirement.

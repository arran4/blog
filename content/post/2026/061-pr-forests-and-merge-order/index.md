---
title: "PR Forests: Issue Ownership, Dependency Branches and Action Tables"
date: 2026-11-26T12:45:00+11:00
draft: false
guidance: ["agent-management"]
tags: ["agents", "git", "github", "pull-requests", "workflow", "architecture", "testing"]
categories: ["Software Development", "LLM Instructions", "Automation"]
---

<!-- cspell:words DAG retarget retargeted retargeting worktree worktrees workstream workstreams dogfood Antigravity -->

When I have a substantial repository change to make, I want to review and merge useful pieces independently, without resolving the same conflict several times. I also want coding agents to make progress without waiting for me to merge every prerequisite.

I call this arrangement a **PR forest**. It is a practical application of the dependency tree in my [unified AI-assisted repository development process](/blog/post/2026/059-ai-assisted-repository-process/), not another competing process.

A forest may contain independent roots, stacked branches and an integration branch that depends on several siblings. Strictly speaking, this can be a directed acyclic graph (DAG), not just a collection of trees.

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

## Action tables: one conditional plan for the whole campaign

The graph describes dependencies; an **action table** makes the whole campaign executable by the human and the coordinating LLM. It is an extension of my earlier merge table, not a replacement for its dependency and failure-routing rules. Merging is only one kind of action. A release, a new question, a coding-agent run, a CI run, a manual test or a dogfood review may be the next thing I actually need to do.

I ask the management LLM to inspect the actual open PRs, their current base branches, head commits, review readiness, conflicts and CI evidence rather than relying on an old plan or an agent's completion report. Then it should present one ordered action table for the remaining campaign, including activities that do not have a PR yet. Do not make me reconstruct the schedule from a merge table followed by unrelated lists of questions, commands, reviews and release tasks.

### What goes into the table

Each row represents an actionable step or an explicit decision gate. Give it a stable identifier so that success and failure can point to another row even as the table is refreshed.

| Field | Meaning |
| --- | --- |
| Done / state | A completion checkbox or explicit state: ready, in progress, waiting, blocked, done or deferred. |
| Action / owner | The actual activity and who must perform it: human, Chat LLM, Agy (Google Antigravity), Codex, another coding agent, or GitHub/CI. |
| Subject / evidence | Direct links to the issue, PR, run, release or relevant conversation; exact branch, commit, command or expected output where needed. |
| Current base → target | For a merge, the observed base and intended destination. For a test or run, identify the actual checkout or deployed version instead. |
| Prerequisites | Earlier action IDs, including semantic dependencies that the Git branch graph cannot express. |
| Review / acceptance | What needs to be checked or demonstrated to consider the row complete. |
| If blocked or failed, go to | An explicit independent action, a corrective action, or stop and reassess. |

Keep PR readiness, conflicts, CI results and dependency availability separate. A completed child PR can be ready for review while its provider remains incomplete; a green CI run is not proof of approval or correctness. Use compact cells and omit irrelevant optional detail, not meaningful gates. A real table should link every available PR, issue, workflow run and release rather than just giving numbers. Use a dash for inapplicable cells and say when evidence is not yet available.

### Example: from implementation through dogfood and release

The following example uses the illustrative PR forest above. The numbers are not live GitHub references. All rows are initially incomplete, and the example assumes the required PR review, checks and approvals will be obtained before any merge.

| ID / done | Action / owner | Subject | Current base → target or test ref | Requires | Acceptance / what to do | If blocked or failed, go to |
| --- | --- | --- | --- | --- | --- | --- |
| A01 ☐ | Merge / human | #100 | main → main | — | Review and merge independent backup tooling | A02 |
| A02 ☐ | Merge / human | #101 | main → main | — | Review and merge build changes | Stop and reassess |
| A03 ☐ | Merge / human | #102 | #101 → main | A02 | Retarget, review and merge platform | Stop and reassess |
| A04 ☐ | Merge / human | #103 | #102 → main | A03 | Retarget, review and merge runtime | A05 |
| A05 ☐ | Merge / human | #104 | #102 → main | A03 | Retarget, review and merge migration | A06 if A04 is done |
| A06 ☐ | Ask question / human + Chat LLM | Module A behaviour | — | A04 | Resolve the open behaviour decision; update issue and prompt | A08 |
| A07 ☐ | Coding-agent run / Agy or Codex | #105 | #105 head | A06 | Continue existing work from the accepted decision; return PR and test evidence | A08 |
| A08 ☐ | Merge / human | #106 | #103 → main | A04 | Retarget, review and merge module B | A07 if runnable; otherwise reassess |
| A09 ☐ | CI / GitHub | #105 checks | Exact #105 head | A07 | Inspect required build and test run | A07 for a code failure; reassess if CI unavailable |
| A10 ☐ | Manual PR test / human | #105 | Exact #105 head | A09 | If needed, build and exercise the proposed change before merging | A07 |
| A11 ☐ | Merge / human | #105 | #103 → main | A09, A10 if required | Confirm current base, diff and approval, then merge | Stop and reassess |
| A12 ☐ | Manual main test / human | Integrated runtime and modules | Current main commit | A04, A05, A08, A11 | Build, run and exercise actual merged behaviour | A16 |
| A13 ☐ | Dogfood review / human + Chat LLM | Usable intermediate milestone | Current main commit | A12 | Use the application in normal work; review findings and decide whether to continue | A16 |
| A14 ☐ | Merge / human | #107 | #103 → main | A05, A08, A11, A13 | Verify integration ancestry and remaining diff | A16 |
| A15 ☐ | Merge / human | #108 | #107 → main | A14 | Review deployment changes | A16 |
| A16 ☐ | Review findings / Chat LLM + human | Test or dogfood feedback | Affected ref | On failure of A12–A15 | Clarify requirements or create/update issues; choose a corrective action | Stop if decision needed |
| A17 ☐ | Final verification run / GitHub or human | Integrated build/test/deploy | Current main commit | A15; resolve any A16 findings | Verify actual merged checkout and deployment where applicable | A16 |
| A18 ☐ | Release / human or authorised automation | Agreed version/tag | Verified main commit | A17 | Approve version, create tag/release and inspect publication run | Reassess release failure |
| A19 ☐ | Release verification / human + Chat LLM | Published release | Actual release tag | A18 | Confirm assets, installation and relevant smoke tests | A16; assess release recovery |

Success advances to the next eligible row, skipping conditional corrective rows that have not been triggered. A failure route is not permission to bypass dependencies: for example, A05 can proceed after A04 fails, but A06 and A08 still require A04. If a failure route reaches a blocked row, choose another explicitly independent action or stop and reassess. Return to skipped requirements before merging their descendants or declaring the campaign complete. A corrective action can add new rows; rerun the affected checks on the new head before proceeding.

The integration PR must wait for #104, #105 and #106 as well as its current base #103. GitHub's single base does not express every semantic dependency. A sibling with disjoint files may still depend on an agreed interface or data format.

### Manual testing and dogfood reviews are different actions

My usual preference is to manually test **merged main**, at useful milestones, rather than check out and build every individual PR. This is distinct from reviewing PR code and automated evidence before approving a merge. A manual main test is a deliberate, bounded check: specify the build/run command, exact ref, scenario to exercise, expected result and where to report observations. Add these rows wherever a meaningful subset of the forest becomes usable, not just at the end.

Occasionally I need to test the code in a PR itself, for example when a risky UI change, bug fix, migration or incompatible change needs direct evidence before merge. Make that an explicit pre-merge action and identify the exact PR head. Keep it separate from the normal main-branch test. State whether the PR must wait for the result or whether the test is optional.

A **dogfood review** is a broader evaluation through actual use of the application, often on main after a useful group of PRs has merged. It may uncover usability, missing functionality or changed requirements that a prescribed manual test would not. Give it a concrete milestone, the build or release being used, the aspects to review and a route back to questions, issue updates or implementation. It need not wait for every planned PR or a public release.

The table should also contain ordinary code review and any required build, deploy, run or manual verification as separate actions when they require a human decision or materially affect the order. Do not conflate a successful test, a completed dogfood review and permission to merge.

### Questions, runs and releases

A question row identifies the decision needed, its owner and the work that depends on the answer. Independent work can continue while the answer is pending. New questions discovered during review belong in the same table; an accepted answer must be reconciled with the relevant issue and implementation prompt.

An agent row identifies the task, chosen agent (Agy, Codex or another coding agent), existing PR/branch or issue, the prompt or continuation instructions, and the required return evidence. Use distinct rows for dispatching work and reviewing its result when that handoff matters. A run row identifies the actual workflow or command, ref, run link if available and expected result. Include both agent and CI runs, distinguish pending, failed, unavailable and passed, and never report an unobserved result as completed. If quota or another external dependency blocks one run, show the resumption condition and continue independent work where appropriate.

Release rows are real actions, not implied consequences of merging. Include the release decision, required verification, target commit and tag, publication and post-release checks where applicable. A release can occur at a useful intermediate milestone if its prerequisites are satisfied. Keep approval boundaries explicit: an action table is a plan, not permission to execute every mutation it lists.

Regenerate the table from live state after a merge, retarget, new finding, agent result or release. Preserve action IDs where practical, mark completed rows and keep skipped or blocked work visible. Use the same table in the next management response so I can see what I should do next, what the assistant can do, and where to resume.

## Integrating the forest

When a forest has already been verified through ordinary merges of the exact provider commits, I prefer ordinary merge commits throughout that forest. Squashing or rebasing upstream changes can change their identities and make a downstream PR appear to contain work that has already landed.

### Merge into main by default, not into the provider

The order matters because review is work. If I review a platform PR and merge it into another feature branch rather than into `main`, the later PR that brings that feature branch into `main` can include the already-reviewed platform changes again. Repeated branch-to-branch merges can accumulate overlapping diffs, making me review the same implementation several times. A chain of dependencies can make that cost grow substantially.

The normal merge order is therefore a **to-main order**, not a list of instructions to merge each PR into its current base. A stacked base is useful during development and review, but is not permission to merge into that branch. The prerequisite must reach `main` first. The next PR must then target `main` and show its own remaining contribution.

For example, in the action table above, merge #101 into `main`, then #102 into `main`, then #103 into `main`. Do not merge #102 into #101 or #103 into #102. This is what allows each review to remain focused on the change it owns.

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

Add explicit retirement milestones to the action table:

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
3. Propose cohesive branches with disjoint ownership where practical. Record provider branches and additional dependencies.
4. Reuse existing work rather than creating competing PRs. Confirm exact head commits and distinguish agent-reported tests from independently observed evidence.
5. Present one dependency-aware action table with stable row IDs, completion state, owner, actual PR and run links, current bases, intended targets, prerequisites, acceptance criteria and explicit failure routing. Integrate questions, coding-agent handoffs, runs, reviews, manual main tests, occasional manual PR tests, dogfood reviews, releases and retirement decisions as applicable.
6. Default to a to-main merge order that avoids reviewing the same changes repeatedly. Identify current bases separately from final merge targets. After merging a provider into main, delete its merged branch when safe and verify dependent PRs were retargeted. Explicitly identify and justify any deliberate feature or release integration branch exception. Stop if the actual destination is wrong.
7. Refresh the same table from live evidence after actions complete or fail. Keep skipped or blocked requirements visible. Include useful intermediate manual main and dogfood milestones, final integrated verification, and explicit release and retirement gates where applicable.
8. Do not interpret a merge recommendation or successful test report as permission to merge, publish, archive or delete.

The aim is to maintain momentum without making the human reviewer reconstruct the dependency graph every time a PR is blocked. The unit of review should be a coherent change, and the unit of completion should be a verified requirement.

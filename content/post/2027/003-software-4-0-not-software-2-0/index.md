---
title: 'Software 4.0: Why "Software 2.0" Skips the Delivery Stack'
date: 2027-01-02T16:51:00+11:00
draft: false
tags: ["software-engineering", "ci-cd", "ai", "opinion"]
categories: ["Software Development"]
author: "Arran Ubels"
discussion: "https://github.com/arran4/blog/discussions/358"
---
<!-- cspell:words ADP Andrej Astra GitClear IaC Karpathy linenos miscompiles MVCC Octoverse SignalFire Stratton -->

I came across the description of AI-assisted coding as "Software 2.0" while watching [If You're a Software Engineer, Watch This Before 2027](https://youtu.be/w3VzxisVgy8) by The Coding Gopher.

The pitch is simple: traditional code was Software 1.0, and now learned weights and prompts replace it. That sounds clean on a conference slide, and it plays well in a short video, but it skips a few decades of real engineering. Worse, it blurs together two completely different things: how software gets written, and how software actually runs and ships.

There is a distinction worth making here. Andrej Karpathy's original [Software 2.0 article](https://karpathy.medium.com/software-2-0-a64152b37c35) (2017) was about neural networks and their learned weights as a form of programming. His [2025 Software 3.0 talk](https://www.youtube.com/watch?v=LCEmiRjPEtQ) extended that idea to programming models in natural language. Those are useful distinctions about how behaviour is specified. Generating an ordinary Go function with an agent is not the same thing as implementing that function with a neural network at runtime.

I am talking about a different stack: the way we engineer and deliver software. If you call AI-assisted software engineering Software 2.0, you are skipping the entire delivery stack between C compilers and coding agents.

## Where the "Software 2.0" pitch breaks down

Outside of web CRUD, glue scripts, and UI prototypes, the idea that prompts or model weights just replace code falls apart fast. A few concrete places where predictable, auditable behaviour isn't optional:

- **Embedded and firmware:** When you are flashing a microcontroller with tight RAM, flash, and timing budgets, you need predictable execution. Interrupt handlers, DMA transfers, and register bitmasks cannot be "mostly right". You need to be able to inspect the instructions, account for timing and understand how the hardware behaves.
- **Compilers:** A compiler's whole job is to preserve semantics while translating source code down to machine code. If a pass miscompiles an edge case, every affected binary built with it inherits the bug. You can use AI to help draft a test case or suggest a refactor, sure, but the compiler itself still has to be debuggable and correct.
- **Databases:** Storage engines, WAL recovery, MVCC, and query planners live or die on invariants. When power gets pulled mid-write, crash recovery needs to restore a consistent state and honour the durability guarantees of the database. A learned index does not relieve the database of those obligations.
- **OS internals:** Schedulers, memory allocators, virtual memory paging, and kernel drivers sit at the lowest trust boundary on the machine. Bugs there don't show up as a funny string in a web template; they show up as kernel panics, silent memory corruption, or privilege escalation holes.
- **Safety-critical and regulated systems:** Avionics, medical devices, industrial control, and financial clearing systems carry legal and physical consequences. The assurance case cannot be "the model usually gets it right on our evaluation set". Depending on the system and applicable standards, you need traceable requirements, reproducible evidence, defined responses to faults and a controlled release process.

None of that means AI tools are useless in those areas. Nor does it mean that a learned component can never be part of one of those systems. It means that using AI to author code does not change the engineering obligations of the resulting code, and putting a model in the runtime introduces a different set of obligations.

## A better version history: 1.0 to 4.0

Software eras don't replace each other. They stack. Every new layer sits on top of the old ones and solves a different bottleneck.

This is a way of looking at the engineering process, not a literal chronology of inventions. Version control, interpreters, automated builds and virtualisation have all been around for a long time, and the boundaries overlap.

### 1.0: Compiled code and manual builds

You write source code, compile or assemble it, link it, and run it. You maintain dependencies by hand, remember the build commands, and copy the resulting executable to the target machine. The software itself is the main thing being engineered.

This layer never went away. The executable that goes onto a microcontroller still has to be built and the machine still has to execute instructions.

### 2.0: Scripting and higher-level runtimes

Shell scripts, interpreted languages, higher-level runtimes, libraries and package ecosystems made it easier to assemble software without writing everything from scratch.

A package manager, a shared library, a reusable build script and a code generator are all ways of avoiding unnecessary work. You can amortise the effort of solving a problem over a large number of applications. You still need the underlying compiled software, and you now have a dependency graph and its own set of maintenance problems.

### 3.0: Automated delivery

There is quite a bit of engineering between getting source code to run on your machine and delivering it to somebody else's machine. I would break this layer up:

- **3.1: Version control and pull requests.** Track what changed, why it changed and who reviewed it. Branches and PRs let people work independently and bring changes together in a controlled way.
- **3.2: CI/CD and automated releases.** Run builds, tests, linting and packaging consistently. Produce identifiable release artifacts, verify them, and publish or deploy the tested version instead of rebuilding it by hand on another machine.
- **3.3: Containers and infrastructure as code (IaC).** Describe the environment the software needs, not just the software. Recreate appropriate environments, isolate builds, and make deployment and rollback repeatable.

This is the infrastructure you need whether the person writing the code is an engineer or an agent. In fact, it becomes more important when the author is an agent.

### 4.0: AI-assisted and agentic authoring

Now an agent can take a specification, inspect a repository, make changes, build and test them, and propose a PR. Multiple agents can work in separate branches or isolated environments. A human can review the intent, the implementation and the evidence.

The old layers are not optional. The agent uses a shell, libraries, compilers and runtimes from 1.0 and 2.0. It uses Git, PRs, tests, releases and containers from 3.0. The output is generally conventional software, even when most of the source was generated by a model.

My version of this stack looks like this (top to bottom):

~~~text {linenos=false}
+------------------+
| 4.0 AI authoring |
+------------------+
         |
         v
+------------------+
| 3.0 Delivery     |
| 3.1 Git / PRs    |
| 3.2 CI/CD        |
| 3.3 Environments |
+------------------+
         |
         v
+------------------+
| 2.0 Abstractions |
| Scripts, deps    |
| Runtimes, libs   |
+------------------+
         |
         v
+------------------+
| 1.0 Code/builds  |
+------------------+
~~~

## More code is not the same as more software

The scale of the change is real. In its [2026 Octoverse report](https://blog.github.com/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/), GitHub reported that agents had produced initial drafts for about 110 million PRs in September 2026, accounting for over 40% of PRs that month, compared with 17% in March. That describes how PRs started, not the proportion of production code written without human intervention.

But how much of the work actually gets delivered?

The 16 December 2026 revision of [Artificial Intelligence in the Firm: Bottlenecks in Software Production](https://fion.ac/jellyfish.pdf), a working paper by Fiona Chen and James Stratton at Harvard, examined 445 million work events involving 720,542 workers across 655 firms. Twelve months after agent adoption, its estimates for the additional change beyond AI assistants were:

- Lines of code: +44.0%.
- Commits: +36.0%.
- PRs opened: +35.7%.
- Jira issues resolved: +13.7% (borderline statistically significant).
- Jira epics resolved: +18.0%.

Meanwhile, the wait for the first human review grew by approximately 60% and time in active review by approximately 59%. Submission to merge took 56% longer. The paper finds no detectable employment effect in this sample over the period studied. It does not say that no software shipped. It says that the increase in coding activity did not pass through to delivery at the same rate.

That makes sense. If I used to review ten PRs a day and can now have an agent produce twenty, I either need to review more efficiently, change what gets submitted, or accept a growing queue. The reviewer is still responsible for understanding the problem and the change. Having an agent generate the next PR while I am trying to understand the previous one does not resolve that problem.

There is also a maintenance cost. [GitClear's 2025 analysis](https://www.gitclear.com/ai_assistant_code_quality_2025_research) of 211 million changed lines found that its measure of cloned or copy/pasted lines rose from 8.3% in 2021 to 12.3% in 2024, while moved lines associated with refactoring fell. That is an observational trend in changed code, not proof that AI caused the entire change. But it is a good reason to pay attention to reuse and consolidation instead of counting generated lines as productivity.

## The agent still has to prove its work

The benchmark numbers are interesting too. As of late December 2026, Anthropic's [Opus 5.6 system card](https://assets.claude.com/7996e9381a207d0a7254bfc3aa6d8a39cb4f5fa9.pdf) reports a 73.0% result on Terminal-Bench 4.1. The [official leaderboard](https://hub.harborframework.com/orgs/terminal-bench/datasets/terminal-bench/5?leaderboard=4-1-0&tab=leaderboard) lists 70.3% for Opus 5.6 and 68.2% for GPT-6.3 Astra with their respective agent harnesses. In its [31 December assessment](https://www.vals.ai/benchmarks/terminal-bench-4-1), Vals AI reports 71.72% for Astra, 67.17% for Opus 5.6 and 63.64% for Gemini 4 Neon using the same Mini-SWE-agent harness.

These are not directly interchangeable scores. The harness, effort setting, task set and measurement method matter. A roughly 70% resolution rate leaves roughly 30% of benchmark attempts unresolved, not a universal failure rate for all real-world engineering tasks.

I don't want the agent to be the ultimate authority on whether its own change works. I want it to produce evidence from the system we already have. In practice:

- Give the agent a clear, bounded specification, including what the change must preserve and how to validate it.
- Work in an isolated checkout with only the permissions needed for the job. Do not give a coding agent production credentials just because it needs to run tests.
- Keep independent tests, linters, static analysis, security checks and build verification in CI. An agent can write regression tests, but it should not be able to silently remove the checks it is being judged against.
- Review the actual diff. Check that the agent solved the problem rather than suppressing an error or introducing a duplicate implementation.
- Build against known source and dependencies, attach provenance and sign release artifacts where appropriate. Test the actual artifact, not merely the source checkout.
- Deploy known versions using controlled permissions, monitoring and a way to roll back.

Deterministic here does not mean every test of a concurrent system always returns the same sequence of events, or that every build is automatically bit-for-bit reproducible. It means the verification criteria, inputs and decisions are explicit, repeatable where possible, and separate from the agent's opinion about its work. Flaky tests, unpinned dependencies and undisclosed manual steps still need fixing.

An agent that says "all tests passed" is not equivalent to an independent CI run showing which tests passed for a particular commit. That difference is one of the reasons I would call this Software 4.0, not 2.0.

## Where do the next senior engineers come from?

The video also raises the question of jobs. The August 2026 revision of Stanford's [Canaries in the Coal Mine?](https://digitaleconomy.stanford.edu/news/canariesaug26/) uses US ADP payroll records through June 2026. Employment of workers aged 22-25 in highly AI-exposed occupations was about 19% below the level implied by keeping pace with less-exposed peers, whereas experienced workers did not show the same gap. That is a relative shortfall, not a 19% fall in all young workers' jobs. The authors do not find broad economy-wide displacement, and acknowledge pre-existing trends and limits to generalisation.

[SignalFire's 2026 talent report](https://www.signalfire.com/blog/signalfire-state-of-talent-report-2026) separately estimates that new-grad and entry-level hiring at its group of major tech firms was about 65% lower than in 2019. Its sample and measure are different from Stanford's, and neither figure means that AI alone caused the decline.

If we conclude that the role of software engineers shifts from implementation towards design and review, then there is a problem. How does a junior engineer become a senior engineer if we remove most of the opportunities to implement things, make mistakes and learn why a particular approach doesn't work?

Learning to read and debug code, understand systems, identify invariants and make trade-offs is not the same thing as learning to prompt an agent. Agents can be valuable teaching tools, but only if the learner is still developing those skills. I would rather see juniors use agents alongside deliberate implementation and review work than have an organisation stop hiring juniors and discover in ten years that it has nobody trained to review the code.

## The important measure

The interesting question for me isn't how many lines of code an AI can write, or which model has the highest benchmark score this month. It is whether I can get a useful, correct, maintainable change from an idea into the hands of somebody who needs it, with less work and without transferring an unreasonable amount of risk to somebody else.

There is a lot that AI can do for us. There is also a lot of existing infrastructure which makes that possible. Software 4.0 is built on Software 1.0, 2.0 and 3.0. You don't get to skip them.

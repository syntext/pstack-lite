# Verify the result and finish

"It compiles" is not evidence. The [Prove It Works principle](../../skills/principle-prove-it-works/SKILL.md) makes the agent check the real artifact before it reports success, and your job is to make "the real artifact" checkable. This page covers stating a finish condition, generating a verification skill for your app, and finishing with verified local changes. A PR is an optional result when you request one.

![A prototype plane flies a real test course while she times it with a stopwatch and robots film and checklist the run; the terminal reads verify: pass, evidence: captured.](./images/verification.jpg)

## State the finish condition up front

Put what done means in the first prompt, in whatever words fit:

```text
/poteto-mode add json output to this command. text output stays byte-identical, the json parses, both run against the sample project. show me the evidence.
```

Now the agent has three checks it can run, not a mood to satisfy. When the reply comes back, it should carry the exact commands and outputs. If a check couldn't run, a good reply says "inconclusive", and you should treat a confident reply without evidence as a red flag.

Match the check to the change:

- A CLI change runs the real command.
- A UI change walks the changed flow in the running app.
- A parser or migration replays a saved input.
- A perf change compares before and after profiles.
- A storage change reads back the written value.

A performance number needs its own checks before you report it. [`/benchmark-checklist`](../../skills/benchmark-checklist/SKILL.md) vets a measurement for its limiter, tuning, limits, errors, repeatability, relevance, and whether the work happened. The [explain-the-number principle](../../skills/principle-explain-the-number/SKILL.md) asks what limits the number before you trust it.

For a small diff you don't fully trust, [`/blast-radius`](../../skills/blast-radius/SKILL.md) finds what it could break elsewhere. It picks the one fact the change is safe because of and proves it by running code instead of writing an essay about it.

## Create a project verification skill

The UI bullet above hides a real requirement. The agent needs a scripted way to drive your app. If your project has one, great. If not, run:

```text
/create-verification-skill
```

[`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md) interviews the repository, not you. It works out what a user touches, how the app launches locally, what can drive it (an existing harness first, otherwise browser and CDP, a PTY, or plain HTTP), what evidence proves behavior, and whether two instances can run side by side. It asks you only what the code can't answer.

It writes `.opencode/skills/verify-<app>/`, agent-facing instructions with exact Launch, Doctor, Drive, Evidence, and Cleanup sections, plus a feature map under `features/` that indexes what the app does and what result proves each feature works. The skill ships a [worked feature-map example](../../skills/create-verification-skill/references/feature-map-example/) with a README index and one file per feature using the four required H2s. Before handing it over, the generator proves the skill once end to end: launch, doctor check, drive one feature, capture evidence, clean up. If that proof fails, don't use the output.

From then on, "verify it in the app" is a step any agent can execute, in this repo, with no setup conversation.

Tests reach least in concurrency, retries, state machines, parsers, and unsafe code. For those, [`/create-formal-verification-skill`](../../skills/create-formal-verification-skill/SKILL.md) generates a project-local skill that formally verifies the code where a bug costs most, using whichever verification tool fits. [`/maintain-formal-verification-skill`](../../skills/maintain-formal-verification-skill/SKILL.md) brings that model back in line with the code after changes, and says whether each failure is drift in the verification or a bug in the code.

Once the verify skill works, a [`/swarm`](../../skills/swarm/SKILL.md) can split a full pass by feature-map entry and aggregate the results.

## Keep the verification skill honest

Apps change and feature maps rot. When yours drifts, run:

```text
/maintain-verification-skill
```

[`/maintain-verification-skill`](../../skills/maintain-verification-skill/SKILL.md) audits the generated skill: one read-only source reader per feature in parallel, then one live pass that drives every mapped feature. It ends in exactly one of three outcomes. `clean` means full coverage and no corrections needed. `changed` means proven local corrections, confined to the verification skill's own directory. `blocked` names the blocker. It never edits product code. If the live pass catches a product regression, it reports the regression instead of papering over it in docs.

## Finish locally

The agent reviews the final diff, cleans it, and reports what changed, the checks run and their results, and any remaining gaps. Small, ordered commits keep the work easy to inspect. Your normal checkout is sufficient; use a worktree when a task needs isolation.

## Request a PR when you want one

```text
/poteto-mode open the pr. small ordered commits, evidence in the description.
```

The [Opening a PR playbook](../../skills/poteto-mode/playbooks/opening-a-pr.md) reuses the reviewed, verified change, prepares the commits and description, pushes the scoped branch, and creates the PR through the available forge tool. It ends by returning the actual URL and verification summary. Ask for this explicitly, either in the original task or after the local change is ready.

Next: [Steer with principle names](./08-principles.md).

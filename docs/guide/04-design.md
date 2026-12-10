# Compare implementations and review changes

`/arena` optionally runs several attempts at the supplied brief and merges the best parts. `/interrogate` has other models try to break the result. When the job is coverage rather than synthesis, `/swarm` fans out slices or races and aggregates their results.

## Fan out attempts with `/arena`

```text
/arena take my prompt to the arena verbatim. i want to compare their proposals with yours.
```

[`/arena`](../../skills/arena/SKILL.md) is the general comparison tool. N subagents attempt the same brief in parallel, each writing to its own worktree or directory. A read-only judge scores every candidate against a rubric. It runs on a different model ID when your configuration allows one, and is skipped when none is available. The coordinator reads each candidate end to end, picks a base, grafts in the best ideas from the losers, and verifies the result.

```mermaid
flowchart LR
    A[One task] --> B[Configured panel]
    B --> C[Candidate 1]
    B --> D[Candidate 2]
    B --> E[Candidate N]
    C --> F[Cross-judge]
    D --> F
    E --> F
    F --> G[Pick a base]
    G --> H[Graft the best parts]
    H --> I[Verify]
```

The panel comes from your [`/setup-pstack`](../../skills/setup-pstack/SKILL.md) configuration, and you can adjust it per task. Ask for more candidates when the decision matters, fewer when it doesn't:

```text
/arena this, 5 candidates. the cache key format is expensive to change later.
```

## Cover slices and races with `/swarm`

```text
/swarm check every package under packages/ against its check.sh. one worker per package. one report.
```

[`/swarm`](../../skills/swarm/SKILL.md) fans N workers across independent slices, coverage matrices, gauntlet lanes, exploration partitions, or declared race arms. Each worker gets its own scope and check, then reports `PASS`, `ISSUES`, or `BLOCKED`. The parent waits for the workers and returns one compact report with any gaps or dropouts.

Reach for it when parallelism buys coverage or lets independent checks race. `/arena` gives every worker the same design or code brief, then picks a base and grafts the best parts. `/swarm` covers slices or runs a race with a selection rule declared up front. It does not use the base-selection and grafting ceremony.

## Break it with `/interrogate`

```text
/interrogate the whole branch, but skeptically. no nitpicks unless it's an actual bug or regression.
```

[`/interrogate`](../../skills/interrogate/SKILL.md) sends the same change and intent to several adversaries on different models, each in its own worktree. Model diversity is the point. Different models have different blind spots. An adversary's finding survives only when a run proves it, such as a failing test or a repro command. The lead reruns each command, keeps the findings whose output shows the failure, and applies nothing automatically.

Read the dropped findings too. The output lists what was dropped for each adversary and why. You can rerun any command it dropped.

## How much comparison does a task deserve?

You might be wondering whether every change needs this. No. Most changes need none of it. A rough ladder:

- A small, finished change you're unsure about needs `/interrogate` alone.
- A standalone decision where independent attempts would help, like naming, formats, or an algorithm, is `/arena` directly.
- A coverage matrix, set of parallel checks, or race with declared arms is `/swarm`.
- A contested change that's expensive to reverse earns `/interrogate` before shipping.

Use these directly when you want comparison or additional scrutiny. Crossing a function boundary alone does not start a separate planning workflow.

Next: [Build and clean the change](./05-build-and-clean.md).

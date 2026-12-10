---
name: arena
description: "Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the losers into it. Use for /arena, 'arena this', 'throw it in the arena', or when one attempt at a non-trivial artifact would lock in the wrong shape."
metadata:
  opencode/autoinvoke: false
---

# Arena

Fan out N parallel attempts at the same task. Read every candidate end to end. Pick the strongest as the base. Graft the best ideas from the others into it. Verify the synthesized result.

Before delegating, read `../setup-pstack/references/model-configuration.md` and resolve roles for the target project. Inheritance, unavailable selections, and nesting limits follow that contract.

## Start

Open a todolist with one entry per phase before launching anything.

1. Frame
2. Fan out
3. Cross-judge
4. Pick
5. Graft
6. Verify

## Phase A: Frame

The N candidates will receive the same prompt, so the prompt is the contract.

1. State the artifact each candidate is producing.
2. Derive the rubric. State what success looks like for *this* task, then turn it into 3-6 concrete gradeable criteria. The rubric is the picker's tool in Phase D. Candidates only see the task.
3. Pick the runners from the `arena runners` role, defaulting to one each on `openai/gpt-6.1-sol#max`, `openai/gpt-6-astra#max`, and `openai/gpt-6-luna-fast#xhigh`. Spawn more when the task calls for more alternatives. Same model N times when the work is generation-bound rather than judgment-sensitive. If a selected runner is unavailable, follow the shared contract, or drop that seat and keep at least two runners, and say so.
4. Assign output paths. Each candidate writes to its own location (a git worktree where possible, otherwise `/tmp/arena-<slug>/candidate-<n>/`), per the **separate-before-serializing-shared-state** principle skill.

## Phase B: Fan out

Spawn all N subagents in one message with `agent: "general"` and `background: true`, each with the task, the path to the shared grounding, its own output path, and instructions to produce the artifact and a short rationale naming the alternatives it considered and what it rejected.

Each rationale names the alternatives the candidate considered and what it rejected.

Track the returned session IDs and wait for every candidate's completion notification before Phase C. A file appearing is not completion. If no independent work remains, end the turn and let the notifications resume you; do not launch duplicate candidates or judges as a way to wait.

If a candidate fails to produce output, proceed with N-1 and note the dropout in the synthesis record.

## Phase C: Cross-judge

After all Phase B candidates complete, choose the judge from the `arena cross-judge pool` role, defaulting to `openai/gpt-6.1-sol#max`, `openai/gpt-6-astra#max`, and `openai/gpt-6-luna-fast#xhigh`. Take the first pool entry whose model ID (without `#variant`) differs from the parent's. An `inherit-parent` or `auto` entry is the parent model and never judges. If you do not know the parent's model, use the first entry and say the model-ID check did not run. If no entry differs, skip the judge and say so. When a judge runs, spawn one read-only judge with `agent: "explore"` on that model. It sees the rubric and the candidates by path label, scores each criterion, and recommends a base with rationale. It runs in parallel with the parent's reading in Phase D, not with the candidates themselves. Don't spawn the judge while candidates are still writing.

## Phase D: Pick a base

Read every candidate end to end before picking.

Score each candidate against the rubric criterion by criterion, not on holistic feel. Compare with the cross-judge only when Phase C ran one. Agreement on the base confirms the pick. Disagreement means one of you is biased or the rubric was ambiguous. When the judge ran, read its rationale too before deciding.

Pick the base on which candidate a future maintainer can extend most easily without breaking invariants. Prefer the cleaner boundary or smaller API when two feel tied, per the Laziness Protocol.

Record the pick and the reason in a short synthesis note alongside the base artifact, including the cross-judge's verdict or that Phase C skipped the judge.

## Phase E: Graft

Walk each losing candidate once more and identify what is worth porting into the base. The signal is usually one or two things per candidate, not most of it.

Fold each graft in by hand, per the **redesign-from-first-principles** principle skill. Don't paste mechanically. The result has to remain coherent under one mental model.

Record what was grafted, from which candidate, and what was rejected and why.

When N candidates converge on the same shape, that is a strong agreement signal. Note the convergence in the record and ship the consensus shape. No graft is needed. When N candidates wildly diverge, Phase A was under-specified. Reframe and re-run rather than averaging the divergence.

## Phase F: Verify

The synthesized artifact has to hold up under the same scrutiny as any other output, per the **prove-it-works** principle skill.

If verification surfaces a problem the arena did not catch, either Phase A was wrong (re-frame and re-run) or one candidate caught it and you missed the graft (go back to Phase E). Don't paper over.

## Outputs

One synthesized artifact. One short synthesis note alongside, naming the base, the cross-judge's verdict or that Phase C skipped the judge, the grafts (with source candidate), the rejections, the dropouts if any, and the verification result.

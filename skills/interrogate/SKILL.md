---
name: interrogate
description: "Use for \"interrogate\", \"adversarial review\", \"multi-model review\", \"challenge this\", \"stress test this code\", \"find blind spots\", or \"tear this apart\". Adversaries try to break a change or design, and only findings proven by a run survive."
metadata:
  opencode/autoinvoke: false
---

# Interrogate

Adversaries try to break a change or a design. A finding survives only when a run proves it. Report the findings. Do not apply fixes.

Before delegating, read `../setup-pstack/references/model-configuration.md` and resolve roles for the target project. Inheritance, unavailable selections, and nesting limits follow that contract.

## Frame

The scope is what the user names. Otherwise it is the branch diff from its merge base with the base branch, through the working tree. Keep these scope rules:

- If the user points at specific files or a diff, use that.
- For local uncommitted work, include staged and unstaged diffs and any untracked files in scope.
- For a branch review, use `git diff <base>...HEAD` with the appropriate base branch.
- If the user's message references recent work, gather the relevant files.

State the intent with the **in-your-own-words** skill, from the user's message, the commits, and the PR description if one exists. Ask the user with the `question` tool only when the intent is unclear.

## Fan out

Run Phase A steps 3 and 4 and Phase B of the **arena** skill, with four changes:

1. Read the `interrogate reviewers` role in place of `arena runners`. Defaults: `openai/gpt-6.1-sol#max`, `openai/gpt-6-astra#max`, `openai/gpt-6-luna-fast#xhigh`. If a selection is unavailable, report it and obtain an available selection or parent inheritance. Do not silently substitute another model.
2. Give each adversary its own git worktree in a temporary directory. Copy the scope's uncommitted changes into it: the tracked diff plus untracked files.
3. Spawn each adversary with `agent: "general"` (it needs a shell to run repros), `background: true`, and its configured model.
4. In place of the arena task and rationale, give each adversary the scope, the intent, its worktree path, and this brief:

> Break this change. Prove each finding with a run against the real code, such as a failing test, a repro script, or command output that shows the wrong behavior. For a design or plan, run a prototype or probe the current tree. Keep repros in your own worktree. Report each finding with a title, the exact command, the output it printed, and the output the intent requires. Leave out anything you did not run. That covers style, naming, structure, and risks that need a future change to matter. No findings is a valid result.

Track the returned session IDs and wait for every adversary's completion notification before Verify, as arena Phase B says.

## Verify

Verify each finding per arena Phase F by rerunning its command yourself. Keep a finding when the output shows the failure and the failure breaks the intent. Drop the rest. Merge findings that share a root cause.

Skip arena Phases C, D, and E. Adversaries find different failures, so the verdict keeps every verified finding, not one adversary's list.

Remove the temporary worktrees when done.

## Output

- **Intent**: the restatement.
- **Findings**: for each verified finding, the command, its output, how it breaks the intent, and the adversaries that found it. Say "no verified findings" when none survive.
- **Dropped**: for each adversary, the count of dropped findings and why.

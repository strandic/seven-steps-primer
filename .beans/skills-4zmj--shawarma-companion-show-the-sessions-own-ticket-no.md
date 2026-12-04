---
# skills-4zmj
title: 'shawarma-companion: show the session''s own ticket, not every run in the worktrees it claims; hide other runs by default'
status: in-progress
priority: normal
type: feature
tags:
    - shawarma
created_at: 2026-12-04T18:03:51Z
updated_at: 2026-12-04T22:10:02Z
---

Owner request, 2026-12-04. Companion 0.3.8.

## Problem

A session's band fills with other sessions' runs. Seen on a machine with about 30 sessions, many running the skill: the session in view showed 7 rows, all `other tree:`, plus `9 runs in other worktrees`. None of them was its own run.

The mod chooses rows by worktree, not by ticket. A session claims a worktree, then shows every marker in it (README, "Which runs a session shows"). Three rules let other sessions' tickets in:

1. A session claims the tree of its working directory and of its project root. Sessions started in the main checkout all claim it, so every marker written there is a row in each of them.
2. A marker written while one of the session's own Write, Edit, NotebookEdit or Bash calls runs is claimed. Long subagent calls make that window wide, so another session's marker written in it is claimed.
3. Claims only grow, and survive `/clear` and `--resume`.

## Proposal

Track the session's ticket, not its worktrees.

1. **Record the last `plan <ticket>` or `run <ticket>` call to the skill.** Two entry points: the typed slash command (prompt submit event) and a `Skill` tool call with the shawarma skill and its args (`tool.call`), which covers model-invoked and orchestrator-dispatched starts. Keep it in the per-session store, so it survives `/clear` and `--resume`. `retro` and calls without a ticket leave it unchanged. The last call wins: a session that moves on to another ticket switches rows.
2. **Show that ticket's marker, in whatever tree holds it.** Look for `.shawarma/active-<ticket>` in every scanned tree. Marker present: the full row. Marker gone: the run ended; the pane says `no longer active`, the band shows nothing.
3. **Fallback when the argument does not name a marker** (a URL, a short id, a path): take the first marker the session's own calls write after the skill call.
4. **A setting for the other runs, default hidden** (owner's preference). Values to weigh: hide them; show only the dimmed count row; show their full rows (an orchestrator session that watches every stream).

## What it may remove

Most of the claim machinery: worktree claims, the 64-call write window, open spans, claims that only grow, and the store clean-up of saved claims, if the store keeps only the ticket. Open beans in that area to re-read against the new design: skills-blde, skills-s475, skills-7y7p, skills-79iv, skills-cq6n, skills-5w5c follow-ups. Some may close as no longer applicable.

## Spike first

- Does a mod receive the prompt text of another plugin's slash command, with its arguments?
- Does `tool.call` give the `Skill` tool's input (skill name and args)?
- Does a forked session (`--fork-session`) reach its parent's store entry? If not, the fallback in step 3 covers it at the next marker write.

## Alternatives not taken here

- Session id in the marker (skills-mvfd): exact, but changes skill text, which waits for a retro (skills-9ft8 hold), and needs the model to know its session id.
- Only stop claiming the main checkout by working directory: smaller, but keeps the heuristics behind the noise.

## Scope

The mod only (mods/shawarma-companion), its README and tests, `marketplace.json` with the version. No skill text. Likely a minor version (0.4.0): what a session shows changes.

## Plan paused: 3 questions (2026-12-04)

Spike record: `docs/plans/2026-12-04-skills-4zmj-own-ticket-rows/spike.md`. All three spike questions executed on Claude Code 2.1.336:

- Typed slash command: yes. `/sk:shaw plan skills-test1` raised `command.run` `{command: "sk:shaw", args: "plan skills-test1"}` and `prompt.submit` with the same `command`. No Skill `tool.call`.
- Skill tool input: yes. A model call raised `tool.call` `{tool: "Skill", skill: "sk:shaw", args: "run skills-test2"}`.
- Fork: no. `--resume` kept the id; `--resume --fork-session` got a new id, and no API names the parent. The store is shared, so the parent's entry is readable but not findable. The step-3 fallback covers a fork at its next marker write.

Questions to the owner (in the session's tab): Q1 the setting for other runs; Q2 what counts as the session's own marker write in the fallback; Q3 how much of the claim machinery goes. Defaults D1–D6 in the plan's `decisions.md`.

unruled: Q1 other-runs setting — default A (picker: hidden · count · full, hidden by default)
unruled: Q2 fallback's own-write test — default A (exact paths only)
unruled: Q3 removal scope — default A (remove claims; store only the ticket)

## Rulings (2026-12-04)

Owner, verbatim: "Go with reco". So Q1 A, Q2 A, Q3 A, and D1–D6 as listed, all rulings (`decisions.md`).

## Plan paused: ruling Q4 (2026-12-04)

The attack lane ran (report: `docs/plans/2026-12-04-skills-4zmj-own-ticket-rows/reports/attack/report.md`). Six of its findings were fixed in the sketch: X1, X2, X3, A3b, A7, A1. Each fix has a test that fails on the old sketch, and the fixes are recorded as defaults D7–D9. Readings at sketch `e55e197`:
- the suite reads `361 pass` / `0 fail`;
- all 18 mutants are caught;
- the base modules read `253 pass` / `108 fail`;
- `freeze_check.py plan.md` prints `PASS`.

Q4 is open. On Claude Code 2.1.337, no Bash result reported the files the call changed: lane A2 found none, and neither did the planner's interactive rerun. So a marker written by Bash is not seen. The recommendation is A: keep the path, note it in the README, and file a follow-up ticket. The ask is in the brief's §9.

unruled: Q4

## Plan done (2026-12-04)

Owner, verbatim: "Go with reco". So Q4 is ruled A, and D7–D9 are rulings as listed (`decisions.md`). The brief is `docs/plans/2026-12-04-skills-4zmj-own-ticket-rows/plan.md`. `freeze_check.py plan.md --repo . --listing <lessons grep>` prints `PASS`. Next step: `run skills-4zmj`.

unruled: none

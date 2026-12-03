---
# skills-zugg
title: marketplace.json lists shawarma-companion 0.2.0 while the mod is 0.3.6; marketplace test red on main
status: completed
type: bug
priority: normal
tags:
    - shawarma-companion
created_at: 2026-12-01T19:30:25Z
updated_at: 2026-12-03T07:51:25Z
---

Found during the skills-gdwc run (Wave 2), on origin/main 7ceeb89.

`node --test scripts/test/*.test.mjs` on origin/main reads `ℹ tests 681 ℹ pass 678 ℹ fail 1 ℹ skipped 2`. The failure:

    ✖ every marketplace entry names a plugin.json with the same name and version
    test at scripts/test/marketplace.test.mjs:16:1

`.claude-plugin/marketplace.json` lists `shawarma-companion` at `0.2.0`; `mods/shawarma-companion/.claude-plugin/plugin.json` is `0.3.6` (bumped by skills-oz54, skills-5w5c, skills-ob78 without the marketplace entry). The changelog says marketplace users only get changes when the version goes up, so they may not be offered companion 0.3.x.

## Fix

Set the companion entry's version in `marketplace.json` to the mod's version, in the same commit as each companion bump. The skill text or the companion's release steps could name the marketplace file (retro).

## Plan (2026-12-03): trivial

Planned on base `432c259` (origin/main), skill strandic 0.11.1, in `.worktrees/zugg` (branch `fix/zugg-marketplace-version`). Lessons since the last retro marker (none written yet, so all of `docs/plans/lessons.md`): one matches, skills-gdwc's "A version bump lists every file that pins the version". Done here: `git grep -n '0\.3\.6\|"0\.2\.0"' -- ':!docs/plans' ':!.beans'` → `.claude-plugin/marketplace.json:25`, `mods/shawarma-companion/.claude-plugin/plugin.json:3`, `mods/shawarma-companion/CHANGELOG.md:8`. Only the first changes.

- **Sites.** `.claude-plugin/marketplace.json`, the `shawarma-companion` entry's `version`. It is set to the version in `mods/shawarma-companion/.claude-plugin/plugin.json` at run time (0.3.6 today; 0.3.7 if the companion 0.3.7 PR merges first). No test, skill text or mod file changes. The ticket's second fix sentence (name the marketplace file in the skill text or the companion's release steps) waits for the retro, skills-9ft8.
- **Red check.** `node --test scripts/test/*.test.mjs` on base: `ℹ tests 681 ℹ pass 678 ℹ fail 1 ℹ skipped 2`, failing `every marketplace entry names a plugin.json with the same name and version`. With the line set to `0.3.6`: `ℹ tests 681 ℹ pass 679 ℹ fail 0 ℹ skipped 2`.
- **Validator.** `claude-personal plugin validate .` (Claude Code 2.1.335) on base: `⚠ … plugins[1].version: Entry declares version "0.2.0" but mods/shawarma-companion/.claude-plugin/plugin.json says "0.3.6". At install time, plugin.json wins (calculatePluginVersion precedence) — the entry version is silently ignored.` and `✔ Validation passed with warnings`. With the fix: that warning is gone, `✔ Validation passed`.
- **Worst case.** A red test and a validator warning. The ticket's worry, that marketplace users are not offered companion 0.3.x, does not hold: plugin.json's version is the one installed (validator reading above; docs below). The change edits one string read by the same resolver, so a wrong value can at most bring the warning back.
- **Outside behaviour.** Claude Code's plugin version resolution. Sources: code.claude.com/docs/en/plugins/marketplace-reference.md, "Plugin entries", `version`: "When `plugin.json` also sets `version`, `plugin.json` takes precedence and `claude plugin validate` warns."; code.claude.com/docs/en/plugins/host-marketplace.md, "Keep users up to date": "Users get a new copy only when the plugin's computed version differs from the one they have." Executed: the validator reading above.

What the planner saw (not folded in):

- **S1.** The same host-marketplace section says "Don't set `version` in both `plugin.json` and the marketplace entry." Dropping `version` from the marketplace entries would end this drift for good, but it flips `scripts/test/marketplace.test.mjs` (it pins the entry's version). Proposed for the retro, skills-9ft8, beside the ticket's second fix sentence; not a ticket of its own unless the owner asks.

Defaults (`docs/plans/2026-12-03-skills-zugg-marketplace-companion-version/decisions.md`):

> **What this is about:** two small choices the ticket does not cover. Whether the fix gets a changelog line, and what happens if the companion 0.3.7 work merges first, since it sets this same line.

- **D1.** A changelog line? A (reco): none; the mod's files and what users install do not change. B: a "Fixed" line under the companion's version at run time; the 0.3.7 work is editing that changelog too, so B risks a conflict. Unexecuted (prose only).
- **D2.** The 0.3.7 work's branch sets the entry to `0.3.7` (`git diff origin/main fix/1tr4-row-cells -- .claude-plugin/marketplace.json`: `-"version": "0.2.0"`, `+"version": "0.3.7"`). A (reco): if it merges first, the run re-runs the red check on the new main; on `fail 0` the ticket closes as fixed by that PR, with no PR of its own. B: open a PR anyway (it would have an empty diff). Unexecuted until that merge.

unruled: D1 changelog line for the marketplace fix — default A (none)
unruled: D2 the 0.3.7 PR merges first with the entry set — default A (close as fixed by it)

## Run (2026-12-03): PR 21

Trivial go; D1 and D2 stood as DEFAULTs (D2 not triggered: `origin/main` `432c259` still listed `0.2.0`, the companion 0.3.7 work unmerged). Branch `fix/zugg-marketplace-version`, fix `6d24eba`, base `432c259`. PR: https://github.com/strandic/skills/pull/21 — Verification, Decisions and Findings tables there.

- Suite `node --test scripts/test/*.test.mjs`: base `ℹ tests 681 ℹ pass 678 ℹ fail 1 ℹ skipped 2`; head `ℹ tests 681 ℹ pass 679 ℹ fail 0 ℹ skipped 2`, the same two skips. No linter configured; JSON parse `json ok`.
- `claude-personal plugin validate .` at head: `✔ Validation passed`, no `plugins[1]` warning.
- `check_pr.py <this ticket> <body> --repo .worktrees/zugg --base origin/main` (strandic 0.11.1): `PASS`.
- DEFAULT rows: D1, D2. Finding: one DECLINE (out-of-scope), version set in both places, proposed for the retro.

## Merged (2026-12-03)

PR 21 merged as `1db0f30` (fix `6af2494`). On `origin/main` `1db0f30`: `node --test scripts/test/*.test.mjs` → `ℹ tests 681 ℹ pass 679 ℹ fail 0 ℹ skipped 2`. Follow-ups: none filed; the version-in-both-places finding is for the retro.

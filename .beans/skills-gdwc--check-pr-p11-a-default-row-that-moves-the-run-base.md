---
# skills-gdwc
title: 'check_pr P11: a default row that moves the run base fails when a §5 rule names the old base commit'
status: completed
type: bug
tags:
    - shawarma
created_at: 2026-12-01T17:27:47Z
updated_at: 2026-12-01T17:27:47Z
---

Field report, 2026-12-01, on strandic 0.11.0. Commit ids below are made up; the shape is the reported one. Reproduced on origin/main's check_pr.py by calling `default_gate_fails` on the shape below.

## What happens

A §9 default row records the routine Wave-0 move of the run base, which run.md's W0 step allows as a default:

    | W0 | <date> | default | base | `1a2b3c4` → `5d6e7f8` | none of §3's files changed between the two; R2's base file is unchanged |

The brief's §5 R2 names the old base in backticks, as the commit its comparison file was made on:

    **R2** The type check adds no error to the base's. … The base file is made by the same pipeline on `1a2b3c4`. …

check_pr prints:

    FAIL P11 brief line 230: default row 'W0' changes §5 R2 ('`1a2b3c4` → `5d6e7f8`'); a gate change is a RULING

The rule did not change: same command, threshold and base file.

## Why

`default_gate_fails` flags a default row when any backticked span of its was → now cell (`c[4]`) equals a backticked span of a §5 rule:

    hit = {i for i, sp in rule_spans.items() if spans(cell) & sp}

A bare commit id is a span in both places, so the match means nothing: the rule uses it as its dataset's commit, the row as the old run base.

## Why the author cannot work around it

- §9 is append-only after `run`, so the row cannot be reworded.
- A later §9 RULING row does not help: P11 reads the default row itself.
- The only path left is pasting a FAIL judged false under Verification, with a ticket against the checker.

## Suggested fix (to weigh)

Leave spans that are only a commit id out of the span match:

    SHA_ONLY = re.compile(r"(?=[0-9a-f]*\d)[0-9a-f]{7,40}")
    hit = {i for i, sp in rule_spans.items()
           if {x for x in spans(cell) & sp if not SHA_ONLY.fullmatch(x)}}

The FIELD_WORDS route still catches a real change to the commit a rule reads, since such a row names the rule and a field word (`R2 dataset: base file on `1a2b3c4` → on `5d6e7f8``).

Alternative: keep commit-id spans but count them only when the cell also names the rule id. Either way, update the docstring's P11 paragraph ("fails when it quotes a backticked span of a §5 rule").

## Tests (test_checks.py, RulesRound11, test_p11_a_default_row_that_changes_a_gate_rule)

- good, run-base move: a §5 rule naming a commit id as its base, and a W0 default row moving the base from that id. No P11.
- bad, real dataset change: `| D1 | … | default | §5 | R1 dataset: base file on `1a2b3c4` → on `5d6e7f8` |`. P11.
- The existing value case (`spill=0` → `spill=1`) still fails: not a commit id.

GOOD_BRIEF may have no §5 rule with a backticked commit id; add one or a variant brief.

## Optional, skill text (retro only, skills-9ft8 hold)

A line in run.md's Wave 0 step or the brief template's §9 guidance: a base-move row says "run base moved" and does not repeat a commit id a §5 rule names.

## Done when

- `python3 skills/shawarma/test_checks.py` passes with the new cases.
- The shape above reads no P11.
- Changelog entry and version bump, per the repo's rules.

## Design interview (2026-12-01)

G1 (RULING), how P11 treats a commit id quoted in both a §5 rule and a default row. Options: A drop commit-id spans from the match; B a shared commit id counts only when the cell names the rule; C as B, a commit id needing a digit and a letter a–f. Spike over 12 cases on origin/main 7ceeb89: C wrongly passes one (a hex value a rule quotes, row not naming it), A three, B two. Owner: "Go with reco" → **C**.

## Plan (2026-12-01) — brief, awaiting go

Brief: `docs/plans/2026-12-01-skills-gdwc-p11-run-base-move/plan.md` (sketch `docs/plans/2026-12-01-skills-gdwc-p11-run-base-move/sketch.patch`, attack lane report `docs/plans/2026-12-01-skills-gdwc-p11-run-base-move/reports/attack/report.md`, rulings in `docs/plans/2026-12-01-skills-gdwc-p11-run-base-move/decisions.md`).

```
$ python3 -B skills/shawarma/freeze_check.py docs/plans/2026-12-01-skills-gdwc-p11-run-base-move/plan.md --repo .
PASS
```

Executed at plan time on base 7ceeb89: sketch suite `Ran 152 tests` / `OK`; tests in, fix out: `FAILED (failures=1)`, the new test alone; base `Ran 151` / `OK`. Attack lane: 72/72 grid cases agree with an independent oracle; the ticket's shape via the CLI reads no P11 (base: P11); 0 of 10 committed briefs change P11 verdict. Nine mutants, all red.

> **What this is about:** the version and changelog line, when another plan may ship first.

unruled: D1 the version — default the next patch after main at merge time, read at Wave 4

> **What this is about:** where the new test cases go: a new test beside the one the ticket names.

unruled: D2 the new cases — default a new test method beside the ticket-named one

> **What this is about:** a hex value a rule quotes bare (a checksum) changed by a row that does not name the rule passes, as ruled; the PR's known limit needs a ticket.

unruled: D3 a bare hex value a rule quotes (S1) — default a new ticket, named by the PR's known limit and the changelog

> **What this is about:** a range like R1–R3 in the row counts as naming R2, so the row still fails (the safe way).

unruled: D4 a rule-id range names each rule in it (S5) — default accept

## Run (2026-12-01)

Branch `fix/gdwc-p11-run-base`, cut from origin/main 7ceeb89 (no base move, no W0 row). Tests first (f23dba2, red on the new test only), fix as the sketch (a9907b9). Review round 1: W3-R1 (version in plugin.json and marketplace.json, 0.11.1), W3-R2 (a section cell naming the rule counts, red-first test f1f4387, fix 163acab), W3-R3 ("lowercase" in docstring and changelog), W3-D1 and W3-D2 (brief prose, ruled A); fix-review: W3-R4 (R1's wrong-fix reading and mutant m7). Defaults D1–D4 stood. New tickets: skills-o7im (a bare hex value a rule quotes, D3), skills-zugg (marketplace companion version, red on main before this change). Gate readings and the PR's Verification are in the PR body.

## Closed (2026-12-01)

Fixed in strandic 0.11.1, PR 20, rebase-merged as 0a8cda7. `check_pr.py <brief> <PR body> --repo . --base 7ceeb89 --head 2ea7dca --merged 0a8cda7` on origin/main: `PASS` (P16: decisions.md and §9 unchanged since the merge). Follow-ups: skills-o7im, skills-zugg, skills-wn2q.

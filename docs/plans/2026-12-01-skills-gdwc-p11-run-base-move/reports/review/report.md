# skills-gdwc — review lane 3b (code review) report, round 1 (verbatim)

Head a9907b9 (fix), tests commit f23dba2, base 7ceeb89. Scratch: `gdwc/review` (`head/` = a9907b9, `control/` = tests commit with base check_pr.py, `base/` = 7ceeb89, `mut/` one copy per mutant; scripts `mutants.py`, `attacks.py`, `fuzz.py`, each run `python3 -B <script> <review dir>`). Nothing written to any git tree.

Summary: the fix passes every check. The diff is byte-identical to sketch.patch; all 9 mutants die on the sub-case §7 predicts; the change can only remove P11 FAIL lines. One new false pass for the owner to rule on (F1), two wrong sentences in the brief (F2, F3), one dead piece of planner evidence (F4), one docstring wording gap (F5).

## Raw readings

**1. Mutants** (`python3 -B mutants.py $S`). Each applied by exact string replace to a copy of head's check_pr.py, the script asserting the source changed; test 1 run alone; then all 9 sub-cases as an independent matrix plus a probe "a cell that shares nothing"; then a `COMMIT_ID` probe vector over [deadbeef, 1048576, 1A2B3C4, 1a2b3c, 41-hex, "x 1a2b3c4"].

| variant | test 1 | sub-case red | how its reading differs |
|---|---|---|---|
| control (head) | OK | – | fullmatch 000000; base-move no P11; every guard FAIL |
| m1 no `\d` lookahead | FAILED (failures=1) | "no digit" | fullmatch 100000 |
| m2 no `[a-f]` lookahead | FAILED (failures=1) | "a number, not a commit id" | fullmatch 010000 |
| m3 `re.I` | FAILED (failures=1) | "uppercase" | fullmatch 001000 |
| m4 `{6,40}` | FAILED (failures=1) | "six characters" | fullmatch 000100 |
| m5 `{7,}` | FAILED (failures=1) | "41 characters" | fullmatch 000010 |
| m6 `.search` | FAILED (failures=2) | "41 characters", "a command that holds a commit id" | COMMIT_ID vector as control; matrix: 41 and command at no P11 |
| m7 drop `names_id` (option A) | FAILED (failures=1) | "names the rule" | matrix: "names the rule" at no P11 |
| m8 `all(` | FAILED (failures=1) | base-move assertion | `changes §5 R1 ('`1a2b3c4` → `5d6e7f8`')`; shares-nothing cell reads `R1, R2` (all() of empty set) |
| m9 base line | FAILED (failures=1) | base-move assertion | `changes §5 R2 (…)`; shares-nothing cell no P11 |

All 9 killed on the predicted sub-case; no reading equals the control's or another's (m8/m9 truncated messages match but full lines differ, R1 vs R2, and the shares-nothing probe differs). No full-suite run needed.

**2. Diff vs sketch:** `diff <(git diff 7ceeb89 HEAD -- skills/) sketch.patch` → IDENTICAL. f23dba2 touches only test_checks.py (plus docs); a9907b9 only check_pr.py.

**3. Suites and lint:** base `Ran 151 tests` / `OK`; control `FAIL: test_p11_a_default_row_that_moves_the_run_base (__main__.RulesRound11)`, `Ran 152 tests`, `FAILED (failures=1)`, red line `AssertionError: Lists differ: ["FAIL P11 brief line 87: default row 'W0'[64 chars]ING"] != []` (equals §1 and §4); head `Ran 152 tests` / `OK`. §5 lint exits 0, no output. §2 Sources command prints `re.compile`, `.fullmatch`. Base line 783 is as §1 says.

**4. Prose claims:** docstring 2c equals the old paragraph with exactly the 2c sentence inserted after "settle."; widest line 96. "counts only when the cell also names that rule's id", "7 to 40", the digit and letter requirements: hold. "Hex characters" not exact (F5). Code comment consistent. §2 Partition: all 13 rows re-run give the stated reading. §4 "Only 'names the rule' and the first assertion tell G1 from the base": false (F2). §5 R1 "option A, mutant m5": mislabelled (F3).

**5. Call sites** (`git grep` over HEAD, excluding this plan's folder): `COMMIT_ID` new at check_pr.py:682, used only at :790. `default_gate_fails` defined :779, one caller `check()` :1230 (under `not young["P11"]`); only the hit set changed. `names_id` (unchanged, :697): :774 `ruled`, :790 (new), :792 field-word route, :835 `gate_reading_fails`; no change except :790. `spans` (unchanged, :692): :739, :782, :790; no change. freeze_check.py uses none of these; test_checks.py reaches them only through `cp.check`.

**6. Error surface:** 1500 random default-row cells fuzzed: head's P11 rule set ⊆ base's in 1500/1500, differing in 70, nothing raised; `any()` over an empty set is False, so the new hit set is always inside the old. `COMMIT_ID.fullmatch` on a 10^6-character span: 0.008 s with a digit, 0.012 s without (linear).

**7. Attacks on §6** (`attacks.py`, base → head). Still FAIL on R2 as on the base: `R2's`, `**R2**`, backticked `R2`, `§5.R2`; non-bare-id spans (inner space, `sha^`, `sha..sha`, a span ending in a Unicode digit). Two rules share the commit, cell names R3: base R2+R3, head R3 (correct under G1). Newly pass, all matching G1: a field word with no id; the rule named only in prose; lowercase `r2`; `R2a`; a bare "2"; a cell naming R1 when only R2 shares; two rules share and the cell names neither. New hole when the section cell names the rule (F1).

## Findings

**F1 — RULING. A default row whose section cell names the rule passes P11.** check_pr.py:790 `names_id([cell], i)` reads only the was → now cell, so `` | W0 | … | default | §5 R2 | `1a2b3c4` → `5d6e7f8` | … | `` passes though it records a change to §5 R2's data commit; same with "dataset" in the cell and no id. Repro `attacks.py`:
```
A section cell names R2                       {'base': ['R2'], 'head': '-'}
A section cell R2 + dataset word in cell      {'base': ['R2'], 'head': '-'}
```
Executed alternative `names_id([c[3], cell], i)` (scratch `variant_sec/`): suite `Ran 152 tests` / `OK`; the run.md W0 shape (section `base`) still no P11; the `§5 R2` section gives `FAIL P11 brief line 87: default row 'W0' changes §5 R2 …`. A ruling: G1 says "the cell", and the docstring says "the section cell is not read".

**F2 — APPLY (brief prose, via §9).** §4's "Only 'names the rule' and the first assertion tell G1 from the base" is false: "names the rule" FAILs on the base too (`P names the rule {'base': ['R2'], 'head': ['R2']}`); it tells G1 from option A (kills m7). Only the base-move assertion tells G1 from the base.

**F3 — APPLY (brief prose, via §9).** §5 R1's "nearest wrong fix (option A, mutant m5)" names the wrong mutant: option A is the 7th `mutant:` row (m7); m5 is `{7,}`. m7 executed red on "names the rule" (`FAILED (failures=1)`), as R1 states. §5 also cites `.worktrees/gdwc-spike`, which no longer exists.

**F4 — DECLINE (superseded).** §7 cites `reports/spike/mutants.txt` (not in the run tree; untracked in .worktrees/gdwc). Its M1 and M2 never applied (`AssertionError: (?=[0-9a-f]*d)(?=[0-9a-f]*[a-f])` then `OK`: the shell lost `\d`). Superseded by this lane's live kills (m1 red on "no digit", m2 on "a number, not a commit id").

**F5 — RULING (minor).** The 2c docstring sentence and the §3 changelog line say "7 to 40 hex characters, at least one digit and one letter a-f"; §2 says "lowercase hex" and the regex accepts only lowercase. `1A2B3C4` still always counts (`P uppercase {'base': ['R2'], 'head': ['R2']}`; `COMMIT_ID.fullmatch('1A2B3C4')` None; m3 killed on "uppercase"). Adding "lowercase" makes it exact. A ruling: §3 freezes these words.

Verified with no finding: diff equals sketch.patch, red set, base and head suites, lint, Sources command, subset property and timing, every call site, A3-style id confusion (`R2a`, ranges).

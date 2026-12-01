# skills-gdwc — a default row that moves the run base passes P11

Ticket `skills-gdwc` (no siblings folded) · authority: the owner's ruling G1 (option C) in [decisions.md](decisions.md), 2026-12-01, after a design interview · planned 2026-12-01 (claude-opus-5-5; skill 0.11.0) at base `7ceeb89 plan(skills-ob78): §9 row W3-D2 (void scan self-test ticketed as skills-rccj)` (origin/main) · branch `fix/gdwc-p11-run-base` in `.worktrees/gdwc-run`, cut from `origin/main` after a fetch, with this plan's `plan(skills-gdwc)` commit (branch `plan/skills-gdwc`) cherry-picked first; PR + squash. Lessons read: the house listing, `grep -n '^## ' docs/plans/lessons.md` on origin/main, run now: `5:## skills-v2tm`, `11:## skills-bnbu`, `16:## skills-cm2l`, `22:## skills-lhwh`, `27:## skills-4eqz`, `32:## skills-cb5t`, `39:## skills-oz54`; plus the skills-ob78 lessons on the local main (not yet on origin/main). Each: skills-v2tm containment through links `no: no path followed`; skills-v2tm oracle from the contract's words `matches §4` (each case's expected verdict is ruling G1's text, not the sketch's output); skills-v2tm mutants per round `matches §7`; skills-bnbu stated wait `no: no wait`; skills-bnbu probe a docs word `matches §2` (the docstring says "7 to 40 hex characters, at least one digit and one letter a-f", the regex's exact test); skills-cm2l enumerate every catch `no: no catch on the path`; skills-cm2l comments made false `matches §3` (the P11 docstring paragraph is rewritten in the sketch); skills-cm2l rule the version at the gate `matches §3` (D1); skills-lhwh trivial note `no: briefed`; skills-lhwh `--base origin/main` `matches §5`; skills-4eqz loose matcher re-probed on a wider input `matches §7` (A1, A3: `names_id` now decides more rows); skills-4eqz branch from the remote base `matches` this header; skills-cb5t decisions check at the plan ending `matches §5`; skills-cb5t run note before the last readings `matches §5`; skills-cb5t P12 result cell `matches §5`; skills-cb5t bash loops `no: no loop in a gate`; skills-oz54 re-run the enumeration at W0 `matches §5`; skills-oz54 clean-up from the operation's result `no: no clean-up`; skills-oz54 "pre-existing" quotes a base reading `matches §2` (S1, S2 read on the base); skills-oz54 decisions line per §9 default `matches §5`; skills-oz54 repo check_pr beside the installed one `matches §5`; skills-ob78 time a number from the docs `matches §2` (the 4% and 1.5% figures are computed, S2); skills-ob78 last plans-folder commit before the gate `matches §5`; skills-ob78 read the failing line of every red `matches §4`.

## 1. What (the defect or goal, measured)

`check_pr.py`'s P11 fails a §9 row whose "whose ruling" cell is `default` when its was → now cell shares any backticked span with a §5 rule (`skills/shawarma/check_pr.py:783`, `hit = {i for i, sp in rule_spans.items() if spans(cell) & sp}`). A Wave-0 row recording that the run base moved, `` `1a2b3c4` → `5d6e7f8` ``, fails whenever a §5 rule names `1a2b3c4` as the commit its comparison file was made on. Nothing about the rule changed. §9 is append-only after `run`, and P11 reads the default row itself, so the author cannot clear it.

Executed on the base (`7ceeb89`), the ticket's shape built from the test fixture `GOOD_BRIEF` with an R2 rule naming `1a2b3c4`: `FAIL P11 brief line 87: default row 'W0' changes §5 R2 …; a gate change is a RULING` (the red reading of test 1, §4).

## 2. The design

Ruling G1, option C: a shared span that is **only a commit id** counts only when the was → now cell also names that rule's id. A commit id is 7 to 40 lowercase hex characters holding at least one digit and at least one letter a–f. Every other shared span counts as before. The field-word route (a rule id plus command, expected, threshold, dataset, slice or settle) does not change.

Sketch: [sketch.patch](sketch.patch), `EXECUTED (inputs: the Partition rows below; the full suite)`. The code lines:

```python
# 2a — beside FIELD_WORDS
COMMIT_ID = re.compile(r"(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{7,40}")

# 2b — default_gate_fails, replacing `hit = {i for i, sp in rule_spans.items() if spans(cell) & sp}`
        # A commit id shared with a rule is the rule's data commit there and, here, often the old
        # run base: it counts only when the cell names the rule.
        hit = {i for i, sp in rule_spans.items()
               if any(not COMMIT_ID.fullmatch(x) or names_id([cell], i) for x in spans(cell) & sp)}
```

2c — the module docstring's P11 paragraph gains, after "settle.": "A span that is only a commit id (7 to 40 hex characters, at least one digit and one letter a-f) counts only when the cell also names that rule's id: a row recording that the run base moved may quote the commit a rule reads its data from." The paragraph is re-wrapped at 96 columns; no other word changes.

Rejected options: A (drop commit-id spans from the match) and B (the same as C without the letter requirement), per ruling G1 in [decisions.md](decisions.md).

**Sources** — no outside behaviour: the change calls Python's `re` only, with constructs the file already uses (`(?=…)` lookaheads, `fullmatch`). Listed by `git diff origin/main -- skills/shawarma/check_pr.py | grep '^+' | grep -o 're\.[a-z]*\|\.[a-z]*match'` on the sketch tree: `re.compile`, `.fullmatch`.

| sentence (§ · label) | source | verbatim quote | attack-lane re-read |
|---|---|---|---|

**Partition** — the changed line 2b reads: the span kind, whether the cell names the rule, whether a field word is present. Executed by the planner's probe (12 cases, sketch tree; base, A and B columns beside it) and by test 1's five cases:

| kind | who writes it / how it reaches the line | executed case | reading (sketch) |
|---|---|---|---|
| bare commit id (digit + letter), no rule id | the W0 base-move row; R2 names the commit as its data's | `` `1a2b3c4` → `5d6e7f8` `` | no P11 (base: FAIL) |
| bare commit id, cell names the rule, no field word | an author changing R2's commit in a default row | `` R2 base `1a2b3c4` → `5d6e7f8` `` | FAIL P11 |
| bare commit id, rule id + field word | as above, with "dataset" | `` R2 dataset: base file on `1a2b3c4` → on `5d6e7f8` `` | FAIL P11 (field-word route too) |
| 40-character commit id | a full SHA in rule and row | 40 hex → `5d6e7f8` | no P11 |
| all-digit 7+ number | a rule quoting a number | `` `1048576` → `2097152` `` | FAIL P11 |
| all-digit commit id | a base move whose ids happen to be all digits | `` `1234567` → `7654321` `` | FAIL P11 (accepted by G1: S2) |
| uppercase commit id | a hand-typed id | `` `1A2B3C4` → `5D6E7F8` `` | FAIL P11 (as base; S3) |
| hex letters only | `deadbeef` quoted by a rule | `` `deadbeef` → `cafebabe` `` | FAIL P11 |
| 6 or 41 hex characters | a short or over-long id | `` `1a2b3c` ``, a 41-character span, each `→ `9f8e7d6`` | FAIL P11 (test 1) |
| a rule-id range in the cell | `` R1–R3 `1a2b3c4` → `9f8e7d6` `` | lane A1 | FAIL P11 (S5) |
| hex value with digit and letter, no rule id | a checksum a rule quotes | `` `3f2a9c1` → `9e8d7c6` `` | no P11 (accepted by G1: S1) |
| commit id + a value in one cell | a row quoting both | `` `1a2b3c4` `errors=0` → `errors=1` `` | FAIL P11 |
| value (existing case) | the existing bad row | `` `spill=0` → `spill=1` `` | FAIL P11 |
| a command span holding a commit id | a rule whose command takes `--on <commit>` | `` `python3 tools/gate_lid.py --on 1a2b3c4` → `… --on 5d6e7f8` `` | FAIL P11 |
| cell names the rule for its reading, quotes the commit | "R2 read on `1a2b3c4` by the orchestrator → by lane 3a" | — | FAIL P11 (base: FAIL; no change) |

**Attack readings** (one per §7 line; the lane's report is `reports/attack/report.md`):

- A1 → 72 of 72 cases agree with the lane's own reimplementation of G1. 7- and 40-character ids: P11 on R2 only when the cell names R2; with R1 and a field word, P11 on R1 only. The other ten kinds count as before. Of 16 extra id spellings, 14 agree; `R1–R3` and `R1..R3` name R2 in check_pr (its `names_id` expands ranges) and not in the lane's oracle: S5. Holds; pinned by test 1's sub-cases.
- A2 → sketch: `python3 -B check_pr.py plan.md body.md` prints no `P11` (only `FAIL P12 Verification: §5 R2 has no row`, the fixture body having no R2 row); base: `FAIL P11 brief line 88: default row 'W0' changes §5 R2 ('`1a2b3c4` → `5d6e7f8`'); a gate change is a RULING`. Holds; test 1's first assertion.
- A3 → 12 of 12 agree: a cell naming R10 or R12 does not name R1, and the reverse. Holds; no test (`names_id` is unchanged code).
- A4 → `` `1a2b3c4` and `salt=0` → `5d6e7f8` and `salt=0` ``: P11 on R2; `` base `1a2b3c4` → `5d6e7f8`, still `salt=0` ``: P11 on R2. Holds.
- A5 → fix and tests in: `Ran 152 tests … OK`; tests in, fix out: `Ran 152 … FAILED (failures=1)`, test 1 only; base: `Ran 151 … OK`. Holds; the §4 red set.
- A6 → 72 RULING rows of the same shapes: 0 `P11` lines. Holds.
- A7 → 10 committed briefs: 854 spans in §5 and §9, 17 match the commit-id test and all 17 are commits in this repo (`git cat-file`); 1 commit (`3132753`, all digits) does not match. 53 default rows; 0 briefs change P11 verdict between base and sketch. No real §5 rule quotes a bare hex span. Over all of `docs/plans/**`, 76 spans pass the commit-id test, 21 of them hashes that are not commits (file sha1s, digests): S1.
- The lane found 4 mutants the first test file let live (no digit lookahead, `re.I`, `{6,40}`, `{7,}`). The sketch's test 1 gained four sub-cases (`deadbeef`, `1A2B3C4`, `1a2b3c`, a 41-character span); all 9 mutants now red (§7).

**What the planner saw**

- S1 A hex value a rule quotes (a checksum such as `` `3f2a9c1` ``, or a 40-character file sha1), changed by a default row that does not name the rule, passes P11 with the fix (FAIL on the base). It looks the same as a commit id, so no shape rule can tell them apart. Ruling G1 accepted it; it is a known limit (D3). Executed by the lane: a rule `` Dataset: the transcripts file, sha1 `2ed1fb3d50923e298e3246ff1810e2b680e163f5` `` and a row `` transcripts sha1 `2ed1…` → `a970…` `` read P11 on the base and none on the sketch. No committed brief's §5 rule quotes a bare hex span today (A7).
- S2 A base move whose commit ids are all digits, or hex letters only, still fails P11, as on the base. The share: (10/16)^7 + (6/16)^7 ≈ 3.8% of 7-character ids (all digits alone: `python3 -c "print((10/16)**7, (10/16)**9)"` → `0.0372… 0.0145…`). This repo holds one such id in a brief (`3132753`, A7). Ruling G1 accepted it: a false FAIL wastes the author's time and hides nothing.
- S3 An uppercase commit id fails P11, as on the base. `git` prints lowercase ids, so the shape reaches P11 only by hand.
- S5 A rule-id range in the cell (`R1–R3`, `R1..R3`) names each rule in it, so a commit id shared with R2 counts and P11 fails. The safe direction; `names_id` is unchanged code that §9 rows already rely on.
- S4 A cell that names the rule for its reading and also quotes its commit fails, as on the base. The docstring's "a row naming the rule for its reading … passes" holds for rows that share no span; no change.

## 3. Contract (frozen)

| file | owner | change |
|---|---|---|
| `skills/shawarma/check_pr.py` | implementer | 2a, 2b, 2c, exactly as in [sketch.patch](sketch.patch) |
| `skills/shawarma/test_checks.py` | implementer | test 1 (§4), as in [sketch.patch](sketch.patch) |
| `CHANGELOG.md` | orchestrator | a version section for the next patch after main at merge time (D1), with one `### Fixed` line: "`check_pr.py` P11 no longer fails a `default` §9 row that records a move of the run base when a §5 rule names the old base commit. A span that is only a commit id (7 to 40 hex characters, with a digit and a letter a–f) now counts only when the row also names the rule. A rule's checksum quoted the same way is not caught (the ticket D3 opens)." |
| `.claude-plugin/plugin.json` | orchestrator | `version` to the same patch version (D1) |

No error surface: P11 prints FAIL lines; the change removes FAIL lines for one span kind, under one condition (the cell does not name the rule).

## 4. Tests

1. `RulesRound11.test_p11_a_default_row_that_moves_the_run_base` (`skills/shawarma/test_checks.py`) — *red*. A brief with an R2 rule naming `` `1a2b3c4` `` as its base file's commit and a W0 default row `` `1a2b3c4` → `5d6e7f8` `` reads no P11. Executed red assertion on the base: `AssertionError: Lists differ: ["FAIL P11 brief line 87: default row 'W0'[64 chars]ING"] != []`. The same test holds eight *guard* sub-cases, each expecting P11, each green on the sketch: "dataset" (`` R2 dataset: base file on `1a2b3c4` → on `5d6e7f8` ``), "names the rule" (`` R2 base `1a2b3c4` → `5d6e7f8` ``), and a span shared with R2 by a row that does not name it, for each of "a number, not a commit id" (`1048576`), "no digit" (`deadbeef`), "uppercase" (`1A2B3C4`), "six characters" (`1a2b3c`), "41 characters"; and "a command that holds a commit id" (R1's command `` `python3 tools/gate_lid.py --on 1a2b3c4` `` changed to `--on 5d6e7f8`). Each expected value is ruling G1's text, not the sketch's output: the first is the ticket's shape; each guard is a shape G1 still counts. The red assertion comes first, so on the base the guards do not run; they are read green on the sketch and each is the one a mutant turns red (§7). Only "names the rule" and the first assertion tell G1 from the base; the others pin the commit-id test's edges.
2. `RulesRound11.test_p11_a_default_row_that_changes_a_gate_rule` — *guard*, unchanged: the value, dataset and settle rows still fail.

**Existing tests that change**: none.

| test | why it breaks | new expectation | reading on the tests-commit tree (executed) |
|---|---|---|---|
| — | — | — | — |

Predicted red set on the tests commit (sketch out, tests in; `python3 -B skills/shawarma/test_checks.py`): **`FAIL: test_p11_a_default_row_that_moves_the_run_base (__main__.RulesRound11)`**, `Ran 152 tests`, `FAILED (failures=1)`; every other test green.

## 5. Accept gate

- suite, lint and review per run steps 3–4. Lint: `python3 -B -c 'import ast,sys; [ast.parse(open(f, encoding="utf-8").read(), f) for f in sys.argv[1:]]' skills/shawarma/check_pr.py skills/shawarma/test_checks.py` (sketch tree: no output, exit 0; `py_compile` is not used because it writes `skills/shawarma/__pycache__` into the tree, read on the sketch tree). `check_pr.py` from the run branch (the repo's, beside the installed one) with `--base origin/main` as read at Wave 0.
- live-data run: none needed for the gate. Observation recorded at plan time: the default-row check over the 10 committed `docs/plans/*/plan.md` at origin/main, base and sketch (attack line A7): 53 default rows, 0 briefs change verdict; the only P11 line, the same in both, is a path span.
- rules:
  - **R1** suite: `python3 -B skills/shawarma/test_checks.py`, reading its `Ran N tests` line and its last line (`OK` or `FAILED (failures=F, errors=E)`), `<graded>/<expected>` = ran / 152. Dataset: the synthetic fixtures of `test_checks.py`, read in aggregate; test 1 binds. Settle: once on the final commit. PASS: `failed: 0` (last line `OK`) and ran ≥ 152. Dry-run reading with the fix patched in (`.worktrees/gdwc-spike`): `Ran 152 tests` / `OK`. FAIL reading on the base with the tests in: `Ran 152 tests` / `FAILED (failures=1)`; on the nearest wrong fix (option A, mutant m5): `FAILED (failures=1)`, sub-case "names the rule". Cannot run: the file missing reads `can't open file '…/test_checks.py': [Errno 2] No such file or directory` and no `Ran` line, which differs from PASS.
- orchestrator follow-ups: open D3's ticket before the PR; set the version and changelog (§3, D1); write the bean's run note and every §9 row and decisions line before the gate readings (lessons skills-cb5t, skills-ob78); re-run test 1 and the probe at W0 if the base moved (lesson skills-oz54).

## 6. Worst impact

A default row that changes a rule's data commit, or quotes a rule's hex value, passes P11 and a gate change goes in without a RULING. The first is caught when the row names the rule (test 1, "names the rule"); the second is S1, accepted by G1. ⇒ the executed stand-in is the plan-time attack lane (A1–A7); at run, the code-review lane runs the mutants below.

## 7. Lanes

| lane | files | done when |
|---|---|---|
| 3a adversarial | read-only, scratch dir | §6's worst impact and §3's error surface, by attacks of the lane's own design · the `NOT RUN` lines: none, a planner re-run included · the hostile corpus · the `enumerate:` rows not pinned as §4 tests A1, A3, only where the implementation differs from §2's executed sketch (the orchestrator pastes the diff); executed, each finding with a reproduction and marked `listed` or `own` |
| 3b code review | read-only, scratch dir | the `mutant:` rows below · invariants and this brief · claims check on prose · §3's error surface, by attacks of its own |

Attack lines (plan time; `reports/attack/report.md`):

- A1 enumerate: span kinds {7-hex with digit and letter, 40-hex, 6-hex, 41-hex, all digits, letters-only hex, uppercase, a non-hex letter, `<id>^`, `<id>..<id>`, `v<id>`, a command holding an id} × the cell names that rule {yes, no, another rule only} × a field word {yes, no} → oracle an independent reimplementation of ruling G1 (own regex, own id detection, own backtick split)
- A2 the ticket's exact shape through `check_pr.py` as a CLI on files, base and sketch → oracle a `P11` substring in stdout (base: present; sketch: absent)
- A3 rule-id confusion: rule R1 shares the commit, the cell names R10 or R12; rule R10, the cell names R1 → oracle A1's reimplementation
- A4 a cell sharing one commit id and one value (`1a2b3c4`, `salt=0`) → oracle ruling G1's text (the value counts: FAIL)
- A5 the full suite, fix in and fix out → oracle unittest's own summary
- A6 a §9 RULING row of the same shapes → oracle P11's docstring: RULING rows are not read by the default-row check
- A7 the default-row check over every committed brief's §5 and §9, base and sketch → oracle the per-brief diff of its FAIL lines (a predicate's false positives over the healthy population)

Mutants for 3b (each patched into the sketch, test 1 run alone; the planner's runs in `reports/spike/mutants.txt`):

- `mutant: COMMIT_ID without (?=[0-9a-f]*\d) → test 1 red, sub-case "no digit"`
- `mutant: COMMIT_ID without (?=[0-9a-f]*[a-f]) → test 1 red, sub-case "a number, not a commit id"`
- `mutant: COMMIT_ID with re.I → test 1 red, sub-case "uppercase"`
- `mutant: COMMIT_ID {6,40} → test 1 red, sub-case "six characters"`
- `mutant: COMMIT_ID {7,} → test 1 red, sub-case "41 characters"`
- `mutant: COMMIT_ID.search for .fullmatch → test 1 red, sub-cases "41 characters" and "a command that holds a commit id"`
- `mutant: drop "or names_id([cell], i)" (option A) → test 1 red, sub-case "names the rule"`
- `mutant: all( for any( → test 1 red (the base-move assertion)`
- `mutant: the base line "if spans(cell) & sp" → test 1 red (the base-move assertion)`

## 8. Out of scope

- Skill text (run.md's Wave 0 step, the brief template's §9 guidance): on hold until the retro (skills-9ft8). The ticket's optional line goes there.
- Open P11 tickets not worked here: skills-ehhw (a gate command naming a one-segment file), skills-rm6v (a file renamed under a gate folder), and skills-q44n (M1 against the State files rule). None touches `default_gate_fails`.
- S3 (uppercase ids) and S4 (a reading row quoting the commit): unchanged from the base.
- Out-of-diff review findings: ticket, unless they make a §3 line or R1 false.

## 9. Amendments (append-only after `run`)

| id | date | whose ruling (`<the human>` · `default`) | section | was → now | why (reads without the conversation: no id this brief does not define) |
|---|---|---|---|---|---|
| W3-R1 | 2026-12-01 | the owner ("Go with reco") | §3 (`.claude-plugin/plugin.json`) | the version in `plugin.json` only → in `plugin.json` and the strandic entry of `.claude-plugin/marketplace.json`, both 0.11.1 | `scripts/test/marketplace.test.mjs` pins the two files to one version. With both bumped it fails only on the companion entry (`'0.3.6'` vs `'0.2.0'`), as on the base (ticket skills-zugg); with `plugin.json` alone it also failed on the strandic entry (`'0.11.1'` vs `'0.11.0'`). |
| W3-R2 | 2026-12-01 | the owner ("Go with reco") | §2 2b, 2c; §3 | 2b `names_id([cell], i)` → `names_id([c[3], cell], i)`: a shared commit id counts when the section cell or the was → now cell names the rule; 2c "counts only when the cell also names that rule's id" → "counts only when the was → now cell or the section cell names that rule's id", and "the section cell is not read" → "the section cell is read for that rule id only"; §4 test 1 gains the sub-case "the section cell names the rule" (the base-move row with section `§5 R2`: P11), red on the round's pre-fix head (`AssertionError: [] is not true`) | The review lane found that a default row with section `§5 R2` and cell `` `1a2b3c4` → `5d6e7f8` `` passed P11 with the fix (the base fails it), though it records a change to that rule's data commit. With the change: suite `Ran 152 tests` / `OK`; section `base` still reads no P11. |
| W3-R3 | 2026-12-01 | the owner ("Go with reco") | §2 2c; §3 (`CHANGELOG.md`) | "7 to 40 hex characters" → "7 to 40 lowercase hex characters" in the docstring and the changelog line; the changelog line also says the row's section or was → now cell (W3-R2) | The regex accepts lowercase only; an uppercase id such as `1A2B3C4` still counts as a plain span. |
| W3-D1 | 2026-12-01 | the owner ("Go with reco") | §4 | "Only 'names the rule' and the first assertion tell G1 from the base" → only the first assertion (the base-move row) tells G1 from the base; "names the rule" fails on the base too and tells G1 from option A | The review lane read "names the rule" as P11 on R2 on both the base and the head. |
| W3-D2 | 2026-12-01 | the owner ("Go with reco") | §5 R1 | "the nearest wrong fix (option A, mutant m5)" → option A is mutant m7 (the 7th `mutant:` row of §7); the dry run's `.worktrees/gdwc-spike` was a throwaway tree removed after the plan | The review lane ran m7: `FAILED (failures=1)` on "names the rule", the reading R1 states; m5 is the `{7,}` mutant. |
| W3-R4 | 2026-12-01 | the owner ("Go with reco") | §5 R1; §7 | R1's nearest-wrong-fix reading "option A … `FAILED (failures=1)`, sub-case 'names the rule'" → `FAILED (failures=2)`, sub-cases "names the rule" and "the section cell names the rule"; §7's option-A mutant "drop "or names_id([cell], i)"" → "drop "or names_id([c[3], cell], i)"" | After W3-R2 the code reads `names_id([c[3], cell], i)` and test 1 has the section sub-case. Option A on the head, executed: `FAIL: … (bad='names the rule')`, `FAIL: … (bad='the section cell names the rule')`, `Ran 152 tests`. R1's command, dataset and PASS reading are unchanged. |

## Defaults at this stop

> **What this is about:** the fix needs a version and a changelog line, and another open plan may ship first. A: set the next patch version after main at merge time (0.11.1 if nothing ships before), read at Wave 4, with the `### Fixed` line in §3 (unexecuted: written at run). B: fix 0.11.1 now (unexecuted; conflicts if another fix takes it). Recommend A. Residue: none.

> **What this is about:** the ticket says to put the new cases in the existing test that checks a default row changing a gate rule. The sketch adds them as a new test beside it, with its own R2 rule and helper, so a failure names the base-move case. A: a new test method (executed: suite 152 OK; the red set is that test alone). B: sub-cases inside the existing test (unexecuted). Recommend A. Residue: none.

> **What this is about:** with the fix, a default row that changes a hex value a rule quotes bare (a checksum, a file sha1) passes when the row does not name the rule (S1). The owner's ruling accepted this shape. The PR will list it as a known limit, and the PR checker wants a known limit to name a ticket. A: open a new ticket for it before the PR (executed: the lane's sha1 case reads P11 on the base, none on the sketch). B: no ticket; the changelog names it and the PR does not list it as a known limit (unexecuted). Recommend A. Residue: the new ticket.

> **What this is about:** a rule-id range in the row (`R1–R3`) counts as naming every rule in it, so a commit id shared with R2 still fails P11 (S5). The checker errs toward failing, and the id reading is unchanged code. A: accept (executed: lane A1 extra probes). B: make the commit route read only single ids (unexecuted). Recommend A. Residue: none.

unruled: D1 the version — default the next patch after main at merge time, read at Wave 4
unruled: D2 the new cases — default a new test method beside the ticket-named one
unruled: D3 a bare hex value a rule quotes (S1) — default a new ticket, named by the PR's known limit and the changelog
unruled: D4 a rule-id range names each rule in it (S5) — default accept

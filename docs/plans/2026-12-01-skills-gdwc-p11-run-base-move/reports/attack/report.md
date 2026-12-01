# skills-gdwc — plan-time attack lane report (verbatim)

Working dir: scratchpad `gdwc/lane` (no git tree touched). Setup: `check_pr.py` and `test_checks.py` (plus sibling skill files) from origin/main 7ceeb895 into `lane/o` (unpatched), `lane/f` (fix.patch + tests.patch), `lane/r` (tests.patch only). All patches applied cleanly. Everything run with `python3 -B`.

Oracle for A1/A3/A6 — my own code (`lane/a1.py`), not using check_pr's `spans`/`names_id`/`ids_in`/`COMMIT_ID`: span split = odd parts of a split on backticks; commit id = 7–40 chars all in `0-9a-f`, at least one digit and at least one of a–f; rule id named = `(?<![A-Za-z0-9_-])R2(?![A-Za-z0-9_-])`; field words = a case-insensitive word list. check_pr's verdict = set of rule ids parsed from `FAIL P11 ... changes §5 <ids> (`. Run via `cp.check(plan, GOOD_BODY)`, plan = GOOD_BRIEF with an R2 rule inserted before R1 and D1_S9 replaced by the row under test.

## A1 — 12 span kinds × {cell names R2, no id, names R1 only} × {field word `dataset`, none} = 72 cases
Cell shape: `{id }{dataset }` + `` `<shared span>` `` + `` → `9f8e7d6` ``. (Command case: the rule's command is `python3 tools/gate_salt.py --on 1a2b3c4`; the cell quotes the same whole span.)
**72/72 agree with the oracle.** Raw verdicts:
- 7hex, 40hex (commit ids): R2 named → P11 {R2} (with or without field word); no id → no P11; R1 named + field word → P11 {R1} only; R1 named, no field word → no P11.
- 6hex, 41hex, all-digit `1234567`, letters-only `deadbeef`, uppercase `1A2B3C4`, `g1a2b3c`, `1a2b3c4^`, `1a2b3c4..5d6e7f8`, `v1a2b3c4`, command-holding-a-commit: count as before — no id → {R2}; R2 → {R2}; R1+field → {R1,R2}; R1 no field → {R2}.

Extra rule-id probes (16 cases): 2 disagree with my oracle:
- `` R1–R3 `1a2b3c4` → `9f8e7d6` ``: check_pr {R2}, oracle {}
- `` R1..R3 `1a2b3c4` → `9f8e7d6` ``: check_pr {R2}, oracle {}
  (cause: `names_id` expands ranges via `ids_in`, so a range "names" R2.)
- Agree: `R2's`, `(R2)`, `` `R2` ``, `**R2**`, `R2:` → named; `r2`, `R2a`, `R2-1`, `R22`, `§5R2` → not named; `` `1a2b3c4` → `5d6e7f8`; R2's base file unchanged `` → P11 {R2} (cell names R2); `` `1a2b3c4` → `5d6e7f8` settle `` (field word, no id) → no P11.

## A2 — ticket's exact shape via CLI
Files: `lane/a2/plan.md` (GOOD_BRIEF + `- **R2** The type check adds no error to the base's. … The base file is made by the same pipeline on `1a2b3c4`. …` + §9 row `` | W0 | 2026-12-01 | default | base | `1a2b3c4` → `5d6e7f8` | none of §3's files changed between the two; R2's base file is unchanged | ``), body = GOOD_BODY.
- Patched: `python3 -B lane/f/check_pr.py plan.md body.md` → exit 1, **0 `P11` substrings**; only FAIL is `FAIL P12 Verification: §5 R2 has no row` (fixture body has no R2 row).
- Unpatched: exit 1, `FAIL P11 brief line 88: default row 'W0' changes §5 R2 ('`1a2b3c4` → `5d6e7f8`'); a gate change is a RULING` (plus the same P12).

## A3 — rule-id prefix confusion (lid rule renamed R7; commit-holding rule takes the id under test; each with and without field word)
12/12 agree. Rule R1, cell names R10 or R12 → no P11. Rule R10 or R12, cell names R1 → no P11. Controls R1/R1 and R10/R10 → P11 {that rule}.

## A4 — one commit span + one non-commit span
- `` `1a2b3c4` and `salt=0` → `5d6e7f8` and `salt=0` `` → P11 {R2}.
- `` base `1a2b3c4` → `5d6e7f8`, still `salt=0` `` → P11 {R2}.
Matches ruling C (the non-commit span counts).

## A5 — full suite
- fix + tests: `Ran 152 tests ... OK`
- tests only (fix out): `Ran 152 ... FAILED (failures=1)`, red set = `RulesRound11.test_p11_a_default_row_that_moves_the_run_base`, failing at its first assertion (`p11("1a2b3c4", move)` returned the W0 P11 line) — its later subtests never ran on red.
- unpatched baseline: `Ran 151 ... OK`

## A6 — same 72 shapes as RULING rows (whose-ruling cell `the human (R9 "ok")`)
0 lines containing `P11` across all 72.

## Healthy population (10 `docs/plans/**/plan.md` at origin/main)
- 854 backticked spans in §5+§9; 17 match the commit-id predicate; all 17 verified real commits by `git cat-file` (0 false positives). 1 real commit not matched: `3132753` (all digits; oz54 §9; `git cat-file -t` → commit).
- No §5 rule in any real brief holds a bare hex span.
- 53 §9 default rows total. P11 before vs after (with GOOD_BODY): **0 briefs flip**; the only P11 line in either version is the same (s262 line 316, D10 → G4, a path span).
- The sample has no default row sharing a commit with a §5 rule, so the change is not exercised by real data.

## Findings
**F1 (hex values that are not commits).** Across all `docs/plans/**` at origin/main, 78 backticked pure-hex spans; 76 pass `COMMIT_ID`; 21 of those 76 are not objects in this repo (file sha1s, transcript digests, condition/instrument hashes, a diff hunk `338c338`, ids like `e8620487`). If a §5 rule's dataset or expected value is such a hash, a default row changing it now passes P11 unless the cell names the rule id (and the FIELD_WORDS route needs the id too). Repro `python3 -B lane/fp.py`: rule `` Dataset: the transcripts file, sha1 `2ed1fb3d50923e298e3246ff1810e2b680e163f5` `` + row `` | D2 | … | default | §5 | transcripts sha1 `2ed1…` → `a970…` | `` → unpatched P11 {R2}, patched none; rule `` PASS `aa1eb06f85313e8d` `` + row `` `aa1eb06f85313e8d` → `91d2f12689938090` `` → unpatched P11, patched none. Per ruling C as written.

**F2 (real commit ids the predicate misses).** All-digit or letters-only short ids still count as plain spans, so a run-base move quoting one still fails P11 (real example `3132753` in oz54). ≈3.8% of random 7-hex ids ((10/16)^7 + (6/16)^7). Uppercase ids also still count (`re.I` not set). As ruled.

**F3 (ranges name the rule).** `R1–R3`, `R1..R3` in the cell name R2 for the commit route (via `names_id`/`ids_in`). Ruling C does not say whether a range names. Repro `lane/extra.py`.

**F4 (mutants surviving the suite)** — `python3 -B lane/mut.py`, each on the fixed copy:
- Survive (new test OK, full suite OK): M1 drop digit lookahead; M3 add `re.I`; M4 `{6,40}`; M5 `{7,}`.
- Killed: M2 drop letter lookahead; M6 `search`; M7 option A; M8 `all` for `any` (10 failures).
Missing cases: a letters-only span, an uppercase span, a 6-hex span, a 41-hex span, each shared with no rule id, expecting P11.

**F5 (expected values not independent of the fix).** Three of five assertions in the new test read the same on unpatched code (bad `dataset`, `1048576`, the command-holding case). Only `move` (red without the fix) and `names the rule` (kills M7) separate ruling C from the old code and option A. `1048576` kills M2.

**F6 (ticket items).** "The shape above reads no P11" is not tested in that exact shape (the test's R2 sentence and why cell differ; checked by hand in A2). "Changelog entry and version bump": no change in either patch. The ticket names the existing `test_p11_a_default_row_that_changes_a_gate_rule`; the patch adds a new test. The `spill=0` → `spill=1` case stays covered by the existing test.

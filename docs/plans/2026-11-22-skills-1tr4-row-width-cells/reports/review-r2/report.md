## Fix-review lane, skills-1tr4 review round 2 (head 26e2a7d on origin/main 324197d)

The round-2 test commit is sound. The rebase resolution is clean. W16 and W17 are correct. W14 passes on the head, idle and under load, but its margin is thin: the loaded head read up to x58.4 against the bound 64, and the comment's "a quadratic pass ×256" is wrong. One finding (F1) and one ruling question (F2) follow.

Scratch trees are in /private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-r2/. The "-only" copies hold the file header (lines 1-223) plus the 1tr4 block. head-nooz is the full file with the oz54 block (lines 3432-3756) removed. Probe copies add one `console.log` of the ratio and change nothing else.

Command for every run: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test <copy>/mods/shawarma-companion > <file> 2>&1`

"Load" means 10 `while :; do :; done` loops on a 10-core machine, so every core was busy. They were killed with `pkill -f 'while :'`; `pgrep -f 'while :' | wc -l` then printed 0.

### Check 1: the round 2 commit 26e2a7d (tests only)
- **W17 values are unchanged.** I decoded the `\u` escapes in the new W17 body and compared it with the old raw body: `old==decoded(new): True`. The old body held raw U+180B/180C/180D/180F/1820/2014/2026/00B7. The new body has no non-ASCII. In the whole 1tr4 block (lines 3885-4040), the only non-ASCII is visible characters in comments (· — … × ≤ ☝ §). There are no invisible characters.
- **Head, 1tr4 block only, idle:** 17 pass, 0 fail. Probe: W14 x16.44 (x10.96 on a second run); W16 ticket/title/step/problem 1.00/1.04/1.01/1.09.
- **Head, 1tr4 block only, under load, 9 runs:** all 17 pass.
  - W14 read x32.24, 17.42, **58.42**, 36.08, 38.84, 23.38, 26.19, 29.85, 18.46 (bound 64).
  - W16, worst of all fields and runs: x2.82 (bound 16).
- **head-nooz (full file minus oz54) under load:** 325 pass, 0 fail, 53.5 s.
- **Full head, idle:** 343 pass, 1 fail. The one fail is the known `(fail) the file ran to its end` / `a rejection nothing handled: The operation was aborted.` (skills-ob78), not re-reported.
- **W16 defect (11bd074's part slice reverted, model.ts:440-441):** red.
  - Idle: `(fail) … W16 …`, ticket x63.39.
  - Load: ticket x89.76.
  - The exact pre-round-1 model (3749666) under load: W16 red at x191.23. W17 is red there too.
- **W14 defect, a genuinely quadratic extra pass in `clean`** (in the `matchAll(HIDDEN)` loop, model.ts:221: `for (let i = 0; i < match.index; i += STEP) q += spaced.charCodeAt(i)`):

  | STEP | Idle | Under load |
  |---|---|---|
  | 1 (full rescan) | **red**, x97.47 (256k 10445 ms / 16k 107 ms); fails on the assertion after 72.7 s | **red**, x203.53 |
  | 8 | **green**, x62.58 | **red**, x180.34 |
  | 64 | green, x25.51 | not run |
  | 512 | green, x20.87 | not run |

  Two `indexOf`-based mutants also stayed green: x15.64 and x16.31. They are not quadratic in practice; JSC is fast at these scans.

### Check 2: the rebase resolution in 82fa238 (was e43c32b)
- `git range-diff 1f961fb..04d4149 324197d..HEAD`: commit 1 changes only the hunk's context line, from the end of lhwh to the end of 5w5c. Commits 2-5 show `=`.
- `git diff 324197d HEAD -- tests/band.test.tsx` is one hunk, `@@ -3881,3 +3881,160 @@`, with 0 deleted lines. So main's file, including the oz54 and 5w5c blocks, is untouched, and the 1tr4 block is appended.
- The 1tr4 block on HEAD is byte-identical to the one on 04d4149 (`cmp`: identical).
- Test counts: main 307 + 17 = head 324; the old base 284 + 17 = 301. No duplicate test names.
- **Verdict:** both sides are intact.

### Findings
**F1. The W14 margin comment overstates the margin; the bound is tight under load.** Low severity. **APPLY** (comment; optionally the bound).
- Where: tests/band.test.tsx:3998-4000.
- The comment says "linear reads about ×16 and a quadratic pass ×256". The readings say otherwise:
  - The linear head read up to x58.42 under load (head-only.load3.txt).
  - A full-rescan quadratic pass read x97.47 idle, not x256, because `clean`'s own linear cost per hidden character is large: 16k takes about 17 ms.
  - A quadratic pass 8x lighter read x62.58 idle, which passes.
- So the bound 64 sits between about x58 (correct code, busy) and about x97 (quadratic, idle). That is the same squeeze rounds 1 and 2 hit, at a larger scale.
- Reproduce: run the copies head-only, m14q1-only and m14q8-only and grep `PROBE W14`.
- Fix: put the measured figures in the comment. A wider size ratio would buy margin, but the full quadratic pass already takes 72-184 s per run.

**F2. W14 cannot reliably catch a light quadratic pass.** **RULING:** accept this limit or not.
- The STEP=8 mutant passed idle (x62.58) and failed under load (x180). Detection of quadratic passes lighter than a full rescan depends on the machine and the load. Only a full rescan is caught reliably.
- No change is proposed without a ruling.

No other findings. W16 (bound 16) has wide margins on both sides: correct code read ≤x2.82 under load; the defect read ≥x63 idle and x89.76 or more under load.

Summary: rebase resolution intact, W16 and W17 correct; W14 is green on the head under load but its margin is thin (x58.4 against bound 64), and it catches a full-rescan quadratic pass (x97 idle, x204 loaded) but not one 8 times lighter when idle. Its comment needs correcting (F1 APPLY, F2 RULING).

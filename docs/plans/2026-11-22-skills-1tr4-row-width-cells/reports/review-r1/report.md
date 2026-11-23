## Fix review, round 1: skills-1tr4 (band row measured in screen cells), fix commit 4d90902

**Verdict:** the fix resolves all four reproductions and changes no output it should not change. Two low findings remain. W16 and W14 can still go red on the fixed code under full CPU load (F1, F2). W17 writes invisible characters raw in the source (F3). One more case is not a regression but needs an owner decision: an enclosing keycap mark makes a row as wide as the Mongolian case did (F4, RULING).

### Call sites (tree-wide grep of the worktree; outside docs/, the only hits are model.ts and band.test.tsx)
- `MONGOLIAN_SELECTOR`: defined at mods/shawarma-companion/hooks/model.ts:292. Used once, in `clusterWidth` at :328.
- `clusterWidth` (:321): called by `cellWidth` :338 and by `headCells` :347.
- `cellWidth` (:336):
  - in model.ts: `cut` :453, `rowText` fit :465, avail :484, shownTitle :485, shown :486;
  - in tests: W7 (band.test.tsx:3486/3489) and W17 (:3582).
  - The pane and other modules do not call it.
- `part` (:436): `rowText` problem row :468 (ticket and problem), ticket :471, title :472, step :478, problem :482. No other callers. (The `part` hits at :164-166 are an unrelated local variable in path code.)
- `PART_UNITS` (:430): used only inside `part`, plus test names W12 and W16 (comments only).

Each call site was checked on the fix:
- Every `cellWidth`/`headCells` path changes only where a cluster holds U+180B-D or U+180F. The code-point sweep below shows this.
- Every `part` path, the problem row included, gives the same output as before and runs in bounded time.

### Reproductions, before (0a38552) and after (4d90902). Bun 1.3.11 at ~/.bun/bin/bun is the stand-in for the terminal.
1. **Mongolian selectors.**
   - `cellWidth` of U+1820 followed by U+180B, U+180C, U+180D or U+180F: pre 1/1/1/1, post 2/2/2/2, Bun 2/2/2/2.
   - Title `skills-x — ` + 20 such pairs at 60 columns: pre `cellWidth` 60 but Bun 71. Post `cellWidth` 59, Bun 59. The row now shows 5 pairs then `…`.
   - Script: scratchpad/review-r1/scripts/repro.ts
2. **`part` cost** (rowText, title field, best of 3, under bun):

   | Input | Field length | pre | post |
   |---|---|---|---|
   | Lone surrogate halves | 16k | 26.6 ms | 26.4 ms |
   | | 1.6M | 93.9 ms | 26.4 ms |
   | | 16M | 973 ms | 25.9 ms |
   | ASCII | 16k | 8.6 ms | 7.8 ms |
   | | 1.6M | 67.6 ms | 7.7 ms |
   | | 16M | 567 ms | 7.4 ms |

   In the plugin runtime, the 1,024,000 / 16,000 ratio per field over 5 rounds:
   - pre: ticket 47-77, title 44-61, step 52-62, problem 46-55, problem-only row 58-65;
   - post: 0.90-1.50 (unloaded).
3. **W14 load flake.** Bound 8 → 12, best of 5. 10 rounds alone, post: 3.39-4.33. Pre code, same test: 3.58-4.77. Under 10 busy loops on 10 cores, post: 3.87-9.29 in one run, and 3.26-16.78 in a second run (one round red, see F2).
4. **README prose.** "Except inside a standard emoji" matches what the code does:
   - The England tag flag (RGI) keeps its tags.
   - A non-RGI `usca` tag flag becomes the bare U+1F3F4.
   - Man + ZWSP + ZWJ + woman becomes man, space, ZWJ, woman.

   "Mostly counts more cells; two kinds counted short" is also borne out. Across all code points (alone, after `a`, after `a`+U+180B), the only short readings were Mn/Me marks: 1,384 and 1,383 cases, all the same before and after. The multi-code-point fuzz found non-mark short sequences, all 1 cell short (for example U+2764 U+200D: `cellWidth` 1, Bun 2). One cluster with a mark was 2 short (U+200C U+20E3 U+1F3FB: 2 against 4).

### Attacks run, with readings
- **`part` differential, pre against post (part exported in patched copies):**
  - 69,840 cases, 0 differences. Lengths 1015-1035 with random tails from 26 pieces: lone halves, pairs, RGI emoji, flags, ZWJ, prepend, Hangul jamo, tags, Mongolian, CR/LF. Tails were also forced at units 1022-1027, and 3,000 random strings of 900-1300 units were added.
  - All-`a` fields of 1023/1024/1025/1026/1027 units give output lengths 1023/1024/1025/1025/1025, with `…` from 1025 up, the same as pre.
  - The same boundary probes in the plugin runtime gave byte-identical output pre and post.
  - Why the output cannot change: the cut only reads boundaries at or below unit 1024. The repair of unit 1024 needs only unit 1025, which the slice keeps. A pair split at units 1025/1026 only changes unit 1025.
- **Width rule:**
  - With 1 to 5 selectors after a letter, `cellWidth` equals Bun (chains of 2/3/5: 3/4/6 against 3/4/6).
  - After `a`, a CJK letter, a space or an accented letter, the kept selector adds 1. Bun agrees.
  - A selector alone or after a hidden character is dropped by `clean` (0, as before).
  - U+180E is not matched and is always dropped.
  - Inside an emoji, `cellWidth` counts more than Bun: emoji+VS16 3 against 2, ZWJ family 5 against 2, flag 3 against 2. That is safe.
  - The code-point sweep found no width change other than clusters with a kept U+180B-D/F.
  - `clean(clean(x)) == clean(x)`: 20,000 random strings, 0 failures.
  - Row fuzz against Bun: 400k rows, then 100k with U+20E3 removed:
    - every row ≤ columns by `cellWidth`;
    - by Bun, 5,655 rows over before and 11,766 after (all involve U+20E3, F4); none involve U+180B;
    - without U+20E3: 0 rows over, pre and post.
- **Test suites** (plugin runtime, one at a time):
  - 4d90902: 320 pass, 0 fail.
  - 3efdbed (new tests on pre-fix code): 317 pass, 3 fail.
    - W16 fails for its stated reason: `Expected "ticket true", Received "ticket false"`.
    - W17 fails for its stated reason: `[1,1,1,1]` against `[2,2,2,2]`.
    - Q6-4 is a known store-test load flake.
  - W14 is not meant to go red on pre-fix code: it guards against a flake, not a defect.

### Findings
- **F1 [LOW] W16's bound of ×4 can go red on the fixed code under load.**
  - Where: band.test.tsx, the W16 expect at about :3576.
  - Reproduction: run a copy of W16 (scratchpad/review-r1/solo-post/shawarma-companion/tests/solo.test.tsx) with 10 busy loops (`while :; do :; done`) running on the 10 cores. Reading: `W16 round 0 title 0.79ms 3.21ms ratio 4.05`, above 4. That was 1 of 25 field rounds.
  - Cause: each measurement is under 1 ms, and the floor of 0.05 ms is far below that, so one scheduler stall breaks the bound.
  - The pre-fix code reads ×44-77, so a bound of 16, or a floor of 0.5 ms, still catches the defect with a wide margin.
  - **APPLY.**
- **F2 [LOW] W14's bound of 12 still goes red under full load.**
  - Where: band.test.tsx:3547.
  - Reproduction: same setup. The second run read `W14 ratio 16.78` (1 of 10 rounds). Unloaded, it reads about ×4.
  - A ratio bound cannot tell such a load spike from the ×16 a quadratic pass reads. A larger size ratio would make the margin hold, for example 256k against 16k: linear ×16, quadratic ×256.
  - My load (every core busy) is heavier than a normal parallel run. Under that load the R1-3 change narrows the flake but does not remove it.
  - **RULING** (accept the remaining flake, or widen the size ratio).
- **F3 [LOW] W17 writes non-ASCII raw, including four invisible selector characters (U+180B, U+180C, U+180D, U+180F).**
  - Where: band.test.tsx:3582-3584.
  - Every other test in the 1tr4 block uses `\u` escapes (W1 for example). An editor or leak scanner that strips invisible characters would silently change the test.
  - Reproduction: `sed -n 3582,3584p` the file and print the code points above U+007F. Reading: `U+1820 U+180B U+1820 U+180C …` plus raw `—`, `…` and `·`.
  - **APPLY** (`ᠠ᠋`, `—`, and so on).
- **F4 [LOW, not caused by the fix] U+20E3 (enclosing keycap) after a non-keycap base counts 0, while Bun counts 1.**
  - Where: model.ts:328, the ZERO branch, under ruling Q3.
  - Reproduction: `rowText({…ROW, title:'skills-x — '+'a⃣'.repeat(40)}, 60)` gives `cellWidth` 60 but Bun 71, on both pre and post. scratchpad/review-r1/scripts/keycap.ts
  - This is the same size of overflow (71 at 60) as the Mongolian case R1-1 fixed. The README now discloses it as a joined accent. The fuzz's worst row ran 26 cells over the window, with the terminal's `…` as the backstop.
  - **RULING:** does Q3 cover enclosing marks (Me) as well as accents? If not, open a TICKET.

Nothing else found. The README and comment wording matches what the code does when run. The plan's §2 body text is not updated, but §9 is append-only by design, so that is not a finding.

Scripts and outputs are in /private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-r1/:
- scripts/repro.ts, width.ts, sweep.ts, partdiff.ts, seq.ts, seq2.ts, seq3.ts, keycap.ts, tags.ts
- test-post.txt, test-pretest.txt
- solo-pre.txt, solo-post.txt, solo-post-load.txt, solo-post-load2.txt

**Summary:** 4d90902 resolves all four reproductions, and its `part` output matches the pre-fix code on 69,840 cases and in the plugin runtime. Two APPLY (W16 bound flakes under load; W17 raw invisible characters) and two RULING (W14 still flakes under full load; U+20E3 keycap rows overflow, not caused by the fix).

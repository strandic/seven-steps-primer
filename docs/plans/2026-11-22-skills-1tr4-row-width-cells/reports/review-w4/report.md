## Review lane 3b, skills-1tr4 Wave 4: commits 6e8464b (the W14 comment) and dde80ee (0.3.7 and its CHANGELOG entry)

**Verdict.** Both commits are sound. Every behaviour claim in the 0.3.7 entry held when I ran it. The W14 comment matches the readings in the earlier report. I have four small wording findings and no defect in code. I wrote nothing in the repo or the worktree. I ran nothing that changes git state.

The worktree HEAD is 3674608, a plan-docs commit after dde80ee. `git diff --stat eef6b72 3674608 -- mods/` lists only plugin.json, CHANGELOG.md and band.test.tsx (+5 −3).

Probe copies are in /private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-w4/:
- `copy/` is `git archive dde80ee`, with band.test.tsx swapped for probe.test.tsx.
- `old/` is the merge base 1f961fb, with the same swap.

Every run used: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test <copy>/mods/shawarma-companion > <file> 2>&1`, then `grep PROBE`. The outputs are probe1.txt, probe2.txt, probe3.txt and old.txt in that folder. The probe sources build non-ASCII only with `String.fromCodePoint`, and the output escapes it as `\u{..}`. Every run: 1 pass, 0 fail.

### Check 1: the W14 comment against the report, and the test code
- **Command:** `git -C <wt> diff eef6b72 6e8464b`
- **Reading:** One hunk in band.test.tsx at line 4012. It removes 2 comment lines and adds 3. No code line changed, so the test is byte-identical apart from the comment.
- **Against review-r2/report.md:**
  - Correct code reads ×11 to ×16 idle. The report has x16.44 and x10.96 (line 13). Match.
  - Up to ×58 busy. The report has 58.42 (line 15). Match.
  - A full rescan reads ×97 idle and ×204 busy, red. The report has x97.47 and x203.53, both red (line 27). Match.
  - A rescan 8 times lighter reads ×63 idle (green) and ×180 busy. The report has x62.58 green and x180.34 **red** (line 28). The numbers match, but the comment does not say the busy reading was red. See F1.
- "Comes near the bound" fits: 58 against 64. The comment's "ruling W3-R4" exists in decisions.md:16 and plan.md:205.

### Check 2: each sentence of the 0.3.7 entry, run against the code at dde80ee
**Old behaviour, run at the merge base 1f961fb (old.txt):**
- A 60-column row held 60 UTF-16 characters, 11 of them CJK. That is 71 cells, so the row was wider than the window. Confirmed.
- The emoji row ended `\u{1f600}\u{d83d}\u{2026}`: an emoji split into a lone surrogate. Confirmed.
- `a\u{200b}b` came through unchanged, so a zero-width space was kept. Confirmed.
- The "8 cells" for the host's `<U+XXXX>` marker rests on the plan's research (plan.md:11 and :37, `padStart(4,"0")`). See F3.

**New behaviour at dde80ee (probe1.txt and probe3.txt):**
- **Cut by cells with `…`:** At 40, 41, 60 and 61 columns, the CJK row measured 40, 41, 59 and 61 cells, all with `…`. It is never wider than the window. Confirmed.
- **Emoji not split:** At 60 to 63 columns, the row cut a title of 20 three-person family emoji (man ZWJ woman ZWJ girl) after a whole family, then `…`. The regex for whole families matched every time. Thirty `\u{1f600}` at 30 and 31 columns gave 30 and 31 cells, with no lone surrogate. Confirmed.
- **Characters that draw nothing are dropped:** U+200B, U+FEFF, U+2060, U+00AD and U+FFF9 between letters came out as `abcdef`. Confirmed.
- **U+200C and U+200D are kept:** in Persian (`\u{645}\u{200c}\u{6cc}`), in an Indic half form, and alone between `a` and `b`. Confirmed.
- **Standard (RGI) emoji keep their hidden parts:** the family emoji, the Scotland tag flag, ❤ followed by U+FE0F, and the keycap `1` U+FE0F U+20E3 all come out unchanged. Tag characters after a plain `a` are dropped (`ab`). Confirmed.
- **A variation selector after its character is kept:** `\u{2603}\u{fe0e}` and `\u{845b}\u{e0100}` are kept. A selector at the start of the text is dropped. Confirmed.
- **"About the first 1,000 characters":** `PART_UNITS` is 1024 UTF-16 units (model.ts:430). Tested:
  - 1,500 × `a` then `Z`, in 3,000 columns: 1,062 cells, no `Z`, ends with `…`.
  - 1,100 × U+200B then `visible`: the title shows only `…`.
  - 50 rows with a 2,000,000-unit title took 83 ms in total, so the work is bounded.
  - Correct for plain text. Wrong for emoji-heavy titles. See F2.
- **Host backstop:** register.tsx:858 gives each band row `<Text … wrap="truncate-end">`. The existing test at band.test.tsx:3967 asserts this. I read this one from the code; I did not run it. The more-row (:868) has no `wrap`, but it holds only ASCII counts, and the entry says "a row".
- **The Limit sub-bullet:** It agrees with `clusterWidth` (model.ts:321-334). Unknown widths are counted high, and `HOST_PLUS_ONE` raises some characters to 2. Accents (Mn) count 0. It also agrees with README.md:79. Not run for the rare one-short sequences; those are already tracked as skills-nf10 (clusters counted short).

### Check 3: house style, plugin.json, and the README
- **Style:** The entry has the same shape as 0.3.3 to 0.3.6. That is `## [0.3.7] - unreleased`, `### Fixed`, one bullet ending in the ticket in parentheses, and a `  - Limit:` sub-bullet like 0.3.5.
- **Non-ASCII:** `grep -P '[^\x00-\x7F]'` finds only the visible `…` on line 11. There are no invisible characters.
- **plugin.json:** `git diff 6e8464b dde80ee` shows the single line `0.3.6` → `0.3.7`. Nothing else changed.
- **README against the CHANGELOG (README.md:79):** No contradiction.
  - The README says "mostly counts more". The CHANGELOG Limit says "counts more" and then names the same two exceptions.
  - The README says the host cuts "with `…`". The CHANGELOG leaves the `…` out, which does not contradict it.
  - The README does not mention the 1,024-unit read limit. That is a gap, not a contradiction.

### Check 4: call sites of changed symbols
- **Command:** `git -C <wt> grep -n -E "W14|0\.3\.7|0\.3\.6" dde80ee -- . ':!docs/plans'`
- **Reading:** The only hits are plugin.json:3, CHANGELOG.md:8 and :14, and band.test.tsx:4006 and :4016. No code symbol changed. There are no call sites, as expected.
- `.claude-plugin/marketplace.json:25` has `"version": "0.2.0"` for shawarma-companion. It was not bumped for 0.3.0 to 0.3.6 either, so it is not new here (F5).

### Findings
- **F1. APPLY, low.** band.test.tsx:4016-4017. The comment gives "×180 busy" for the lighter rescan without "(red)". Then "W14 catches a full quadratic rescan, not a light one" reads as never. The report has the lighter rescan **red** at x180.34 under load (review-r2/report.md:28). Suggested: "×180 busy (red)" and "not reliably a light one".
  - A second point on the same line: the comment says "review round 3", but the report's heading says "review round 2" (review-r2/report.md:1). decisions.md:16 says "Round 3" and plan.md:205 says "round 2", so the plan docs disagree too. Use one name.
- **F2. APPLY, low.** CHANGELOG.md:11, "about the first 1,000 characters of each field". The limit is 1,024 UTF-16 units. That is about 1,000 letters, but only 512 characters outside the Basic Multilingual Plane, and about 93 four-person family emoji.
  - Reproduction (probe2.txt): a title of 100 × U+1F468 ZWJ U+1F469 ZWJ U+1F467 ZWJ U+1F466 (11 units each), in 400 columns. Result: `famsShown 93`, 235 cells, ends with `…`. The whole title (about 200 cells) would have fit.
  - Suggested wording: "about the first 1,000 letters of each field (fewer for emoji)".
- **F3. APPLY, low.** CHANGELOG.md:11, "each takes 8 cells". The host's marker is `<U+${hex.padStart(4,"0")}>` (plan.md:37). A code point above U+FFFF, such as a tag character, U+E0100 or U+1D173, draws as `<U+E0001>`, which is 9 cells. Suggested: "8 or 9 cells", or "at least 8 cells". Source: plan research only, not run.
- **F4. DECLINE, style.** CHANGELOG.md:11, "except the joiners …, those inside a standard emoji, and a variation selector". "those" could be read as the joiners. The README's wording at :79 is clearer. The meaning is still recoverable.
- **F5. DECLINE, pre-existing.** marketplace.json:25 still lists shawarma-companion at 0.2.0, against 0.3.7 in plugin.json. Releases 0.3.0 to 0.3.6 left it the same way.

Nothing else. Every behaviour sentence in the 0.3.7 entry is true when run. The W14 test code is unchanged.

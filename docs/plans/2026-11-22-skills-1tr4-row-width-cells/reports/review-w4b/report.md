## Review lane 3b (claims check on prose), skills-1tr4 review round 4: fix 88f6661 against c629c19

Result: all clear. The fix answers F1, F2 and F3. Every claim I checked holds when run. There are no APPLY findings. Two notes are DECLINE.

Scratch dir: /private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-w4b/ (copy/, copy2/, probe.txt, market.txt). I wrote nothing in the repo or the worktree.

### Check 1: the diff is prose only
- Command: `git -C .worktrees/1tr4 diff --stat c629c19 88f6661`, then the full diff.
- Reading: 2 files changed, 4 lines added, 4 removed.
  - `mods/shawarma-companion/CHANGELOG.md`: one line, the 0.3.7 Fixed entry.
  - `mods/shawarma-companion/tests/band.test.tsx`: lines 4015-4017, all `//` comments.
- No code or test logic changed. The `expect(... < 64)` line and `best()` are unchanged.

### Check 2: the W14 comment matches review-r2/report.md
Each claim against the report:
- "fix review, round 2": the report's heading is "Fix-review lane, skills-1tr4 review round 2". Matches.
- "correct code ×11 to ×16 idle": line 13 reads x16.44 and x10.96. Matches.
- "up to ×58 with every core busy": line 15 reads up to 58.42. Matches.
- "full quadratic rescan ×97 idle, ×204 busy (red)": line 27 reads red at x97.47 and red at x203.53. Matches.
- "8 times lighter ×63 idle (green), ×180 busy (red)": line 28 reads green at x62.58 and red at x180.34. Matches, so F1 is fixed.
- "not reliably a light one": matches F2 at line 53.
- "comes near the bound": 58 against 64. Matches.
- "ruling W3-R4": the ruling exists at plan.md:205 and decisions.md:16.

### Check 3: every sentence of the 0.3.7 entry at 88f6661
- Method: `git archive 88f6661 mods/shawarma-companion` into copy2/. I removed band.test.tsx from that copy and added tests/probe.test.tsx, which calls `rowText`, `clean` and `PART_UNITS`. All non-ASCII input was built with `String.fromCodePoint`.
- Command: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test copy2/mods/shawarma-companion > probe.txt 2>&1`.
- Result: exit 0, 1 pass, 0 fail.

Readings (`grep PROBE probe.txt`):
- `PART_UNITS=1024`. One family emoji (U+1F468 ZWJ U+1F469 ZWJ U+1F467 ZWJ U+1F466) is 11 units.
- **A.** A title of 100 families at 400 columns shows `families=93`, then `…`. So an emoji-heavy title is cut before 1,000. This confirms "fewer for emoji".
- **B.** 2,000 × `a` at 5,000 columns shows 1,024 letters, then `…`. This confirms "about the first 1,000 letters".
- **C.** 2,000 × U+4E2D shows 1,024 characters.
- **D.** 2,000 × U+20000 shows 512 characters. See finding 2.
- **E.** 2,000 × U+1F600 shows 512 characters.
- **F, G, H.** Ticket, step and problem each read 1,024. So "each field" holds.
- **I.** A zero-width space is dropped: `"ab"`.
- **J.** ZWNJ and ZWJ (after a Devanagari virama) are kept.
- **K.** VS16 after U+2764 is kept. VS16 at the start of a field is dropped.
- **L.** The England tag-sequence flag is kept whole. A stray tag character is dropped.
- **M.** 40 × U+4E2D at 60 columns shows 11 wide characters, then `…`, then the 37-cell body. That is exactly 60 cells.
- **N.** 40 × U+1F600 at 41 columns shows one whole emoji, then `…`. No emoji is split.

Claims the probes cannot run:
- **"8 or 9 cells" (F3).** The host marker is `` `<U+${hex.padStart(4,"0")}>` `` (plan.md:37). A BMP code point gives 8 characters. The host's hidden list ends at 921599 = U+E0FFF, which has 5 hex digits, so it gives 9. No hidden code point needs 6 digits. So "8 or 9" is exact.
- **"Claude Code cuts its end instead of wrapping".** register.tsx:858 has `wrap="truncate-end"`. The host's own cut loop is at plan.md:35.
- **"were kept".** The 0.3.6 `clean` lets U+200B and similar through (plan.md:11).
- **The Limit sub-bullet.** It is unchanged by this fix and stays backed by W3-D2 (plan.md:207).

### Check 4: marketplace.json
- c629c19 changes one line: `"version": "0.3.6"` → `"0.3.7"` in the shawarma-companion entry. Nothing else changed.
- At 88f6661, a node read shows `market 0.3.7 plugin 0.3.7`. The versions are equal.
- Command: `node --test scripts/test/marketplace.test.mjs > market.txt 2>&1`, run from the worktree. Exit 0.
- ℹ lines: tests 2, suites 0, pass 2, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 63.59.

### Check 5: call sites
- No symbol changed; the diff is comments and prose only.
- `git grep PART_UNITS` at 88f6661 finds only model.ts:430-445, the tests and the beans. Nothing new.

### Findings
1. **DECLINE (out-of-scope).** decisions.md:16 still says "Round 3 fix review: correct code up to x58 …". Those readings come from the round 2 report. The W14 comment now says round 2, which matches the report and plan.md:205. decisions.md was not changed by 88f6661, so a reader who follows "ruling W3-R4" sees "round 3". If the owner wants the log consistent, the wording can be fixed in the plan folder.
2. **DECLINE (style).** CHANGELOG.md line 11, "(fewer for emoji)", names only emoji. Any character above U+FFFF also counts double: probe D reads 512 for U+20000, a rare CJK ideograph. "About" and the main case (emoji) are right, and the rare ideographs are out of the way.

Side note, not a finding: the worktree has two untracked files, `mods/shawarma-companion/tests/real-titles.ts` and `tests/real.test.tsx`. They are in neither commit.

Executed all-clear: F1, F2 and F3 are fixed. Checks 1 to 5 pass.

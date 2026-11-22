# skills-1tr4 attack lane report

## Setup
- I used a throwaway worktree at 1f961fb with the sketch patch applied, plus a second clean worktree for the base. I removed both at the end. I changed no tracked file and installed nothing.
- Scratch files are in `/private/tmp/claude-502/1tr4-attack/`. `head/` and `base/` are copies of the mod, `js/` holds my Bun graders and fuzzers, and the `*.out` files are raw outputs.
- The full suite on head: **313 pass, 0 fail** (`suite-head.txt`).
- How I tested: `model.ts` imports nothing, so I could also run it directly under public Bun 1.3.11 for quick fuzzing. Every finding below was then confirmed in the `claude plugin test` runtime (`confirm.out`), except where I say otherwise.

## Oracle findings (found before running)
- **grade3.js shares the segmenter with the code it grades.** It splits graphemes with `Intl.Segmenter`, the same API the mod uses to cut and measure. The host splits with `Bun.ant.CellSegmenter`.
  - Changed line: also grade with a bound that needs no segmenter: `Bun.stringWidth(whole string) + every char of the m class + every e0r char`. Run it on rows without e0r characters.
- **grade3.js uses only part of the host's m class.** It counts only the Devanagari spacing marks. The binary's `m` class has 74 code points across nine scripts.
  - I graded with the full class, cap 8 (`js/oracle.ts`).
- **A5 part 2 shares its parser.** The glue's exact check (`firstCluster`) and the proposed oracle are both the runtime `Intl.Segmenter`.
  - Changed line: grade against Python `regex` 2.5.140 `\X`. It is an independent implementation, but its Unicode data is older.
  - That run did not finish (see A5).
- **sweep3.test.tsx does not run what A3 asks for.**
  - It runs the ticket, step, problem and malformed rows only for length-2 sequences, and only at 5 column widths.
  - Changed line: `sweep3b.test.tsx` runs length-3 sequences in every field at all 15 widths, plus a row with no ticket, plus every field at once.

## Per line

### A1: every code point
- Command: `probe.test.tsx`, then `bun compare.js probe.out`.
- Reading: equal 1,111,080 · over 984 · **under 0**.
- **Holds.**

### A2: emoji-test.txt 17.0.0
- Command: same as A1, on all 5,225 lines.
- Reading: equal 5,195 · over 30 · **under 0**.
- **Holds for width.**
- Side finding: `clean` changes **1,053 of the 5,225 lines** (1,029 minimally-qualified, 24 unqualified). It drops their ZWJ, so one joined emoji becomes two:
  - `😶‍🌫` → `😶🌫`
  - `❤‍🔥` → `❤🔥`
  - `🏃‍♂` → `🏃♂`
- This follows ruling Q2 (characters are kept only inside an RGI emoji). It contradicts the README's "left out, except inside an emoji".
- Reproduce: `bun js/emo.ts`.

### A3: length-3 sweep
- Original `sweep3.test.tsx` + `grade3.js`: 101,412 rows, with 0 over, 0 lone surrogates, 0 hidden characters, 0 controls, 0 clean2 mismatches. **Holds as written.**
- Changed line (`sweep3b`, 612,360 rows), graded with `js/grade3b.ts` and `js/g2.ts`:
  - **204 rows are wider than the stand-in.** The segmenter-free bound gives the same 204.
  - Every one holds U+FE0F together with a spacing mark in one cluster.
  - Examples: `क` + U+FE0F + `ा`, `ᅡ` + U+FE0F + `ऀा`, `—` + U+FE0F + `ा`. In each the mod counts 2; the stand-in counts Bun 2 + 1 for the mark = 3.
  - No lone surrogates, no controls.
- **Breaks claim 1.** Cause: the VS16 floor sets the cluster to 2 cells, but the host adds the mark's cell on top of Bun's 2.

### A3 extension: base + X and X + base, every code point
- Command: `bun js/pairs.ts`, about 11.1M inputs, then confirmed in the runtime.
- **1,388 combining marks after a base are measured 1 cell short** (Mn 1,382, Me 6).
  - Bun 1.3.11 counts `a` + mark as 2; the mod counts 1.
  - Includes Arabic harakat U+064B–065F, Hebrew points U+0591–05BD, Cyrillic U+0483–0489, Tibetan, Myanmar, and U+20E3 after a non-keycap base.
  - Full range list: `js/mn.ts` output.
- **U+0890, U+0891, U+110BD and U+110CD before a base are measured 1 short.** These are visible prepended marks. The mod counts them 0; Bun counts 1.
- **Rows confirmed in the runtime at 60 columns** (stand-in width, which equals whole-string Bun, so no segmenter is involved):

| Title | Stand-in width |
|---|---|
| Arabic with harakat | 69 |
| Hebrew with points | 68 |
| `क` + U+FE0F + `ा` | 64 |
| `࢐a` repeated | 71 |
| `a⃣` repeated | 71 |

- **Prepend + regional indicator** (`؀🇯`): mod 1, stand-in 2. Found by `js/pairs2.ts`.
  - It also covers the trivial step, stale and other-tree labels, a problem with no ticket, and the context field.
  - Cause: the mod adds 2 for a regional indicator only at the start of a cluster, and `HOST_PLUS_ONE` leaves out U+1F1E6–1F1FF.
- **Breaks claim 1.** Impact: the backstop cuts the row's end. On a phone the row wraps (see the flagged maxLines item below). No false text.
- **Caveat:** the host runs Bun 1.4.4, which I could not run. Whether it also counts these marks as 1 cell is unsourced.

### A4: clean twice equals once
- In the runtime (`confirm.out`): 329,160 inputs (18³ × 5 contexts, plus 300k random strings over 56 kinds), with and without keepNewlines.
  - Reading: **0** not idempotent.
  - No hidden character left outside the kept cases: 0 in 200k strings.
  - `containing()` agrees with iteration on all 56³ strings.
- **Holds in the runtime.**
- Under public Bun 1.3.11: **19 not idempotent.**
  - Example: `clean("\n\u{E0041}️a", true)` gives `"\n️a"`; a second pass gives `"\na"`.
  - Cause: Bun 1.3.11's `Segmenter.containing(1)` returns `"\n\u{E0041}️"`, which disagrees with iteration.
  - The mod depends on `containing()` matching iteration. That is a risk if the runtime changes.
- PART_UNITS boundary: rows are well formed except where the input itself holds a lone surrogate.
  - `clean` passes input lone surrogates through, as the base does: `rowText(title 'a\uD83Db')` is not well formed.
  - **Breaks claim 2 as stated.** It is likely unreachable, because file text is decoded from UTF-8.

### A5: dropped characters never join clusters
- `join.test.tsx` (`mayJoin` against the runtime segmenter): `{"joins":2565,"misses":[]}`. **Holds.**
- Part 2 (every code point before non-ASCII partners): **NOT RUN to completion.**
  - `glue.test.tsx` hit the runner's 600 s file limit twice, even sampled down to joined pairs. `js/glue_x.py` (the `\X` grader) is ready but never got its input.
- Spot cases in Bun (`js/multi.ts`): glue fires for:
  - conjunct `क्` ZWSP `ष`
  - a split flag
  - `👋` ZWSP `🏽` → `👋 🏽`
  - U+0600 + soft hyphen + `ا`
- Classifier false positives: the mod drops ZWJ and ZWNJ where they change the glyph in shaping renderers:
  - Sinhala `ශ්‍රී` → `ශ්රී`
  - Malayalam chillu `ക്‍` → `ക്`
  - `क्‍ष` (half-form) → `क्ष`
  - Persian `ی‌خ` loses its ZWNJ
- Also, `ᄀ` + U+115F/1160 + `ᅡ` becomes the syllable `가`. That is within one cluster, so not a cross-cluster join.

### A6: the cut at PART_UNITS
- Command: `js/a6.ts`, confirmed in the runtime (rows in `confirm.out`).
- Reading: every output is well formed and within width.
- **Breaks the prefix oracle.** The 1024-unit cut is aligned to surrogates, not to clusters. So the row shows a different visible character before `…`:

| Source | Shown |
|---|---|
| family `👨‍👩‍👧` | `👨…` |
| flag `🇯🇵` | `🇯…` |
| `가` (L+V) | `ᄀ…` |
| `é` | `e…` |
| keycap `1️⃣` | `1️…` |
| England flag | `🏴…` |
| `👋🏽` | `👋…` |

- It is reachable only when the first ~1,000 units draw almost nothing (for example, hidden characters).
- Reproduce: title = `'skills-x — ' + '​'.repeat(1009) + FAMILY + 'tail'` at 60 columns.
- Fix: cut at the last cluster boundary at or before unit 1024.

### A7: cost
- Command: `cost.test.tsx` on head and base (`cost-head.json`, `cost-base.json`).
- `rowText`, 256k → 1,024k units, ratio: ascii 1.04, cjk 1.08, emoji 2.4 (0.17 → 0.40 ms), zwsp 1.0, marks 0.94, zwjchain 0.99, flags 1.42, bidi 0.7.
  - **Holds** (bounded, under 1.6 ms).
  - Base is about 0.005 ms per row.
- `clean(…, true)`, first run: zwsp 125 → 1,387 ms (11.1×) and flags 176 → 2,725 ms (15.5×).
- Reruns (`cost2-head.out`, `cost3-head.out`), 256k → 1,024k → 2,048k:

| Kind | 256k | 1,024k | 2,048k |
|---|---|---|---|
| zwsp | 139 ms | 577 ms | 1,038 ms |
| flags | 207 ms | 830 ms | 2,037 ms |
| hfill (U+115F U+1161) | 631 ms | 2,053 ms | 4,557 ms |

- So the growth is roughly linear. The 11–15× was noise in the first run.
- **Holds for linear, but with a large constant.**
  - Worst kind found: U+115F U+1161 pairs, about 2.2–2.6 µs per unit.
  - Base `clean` takes about 0.12 µs per unit even on bidi input.
  - The pane runs `clean` unbounded on plan §1/§9 and decisions text. A 1–2 MB hostile plan.md stalls each pane draw for 2.6–4.6 s.

### A8: real titles
- This repo's `gen-real-titles.py`: 9 titles × 5 widths = 45 rows, **0 diffs**.
- Extended to every plan.md on this machine: 305 distinct titles, 1,525 rows, **0 diffs** (non-ASCII is only `—`, `κ`, `→`, `ö`, `–`).
- **Holds.**

### A9: the pane
- Command: `js/a9.ts`, a 26-line §1 against the base's `clean`.
- Reading: every `\n` kept. Each changed line differs only by hidden characters removed, plus one explained glue space (`ᄀ ᅡ`) and one kept VS16 (`❤️`).
- **Holds per text.**
- Rendered Markdown does change. Checked with markdown-it 3.0.0 CommonMark, not the host's renderer:
  - `**bold**​**more**` → `<strong>bold****more</strong>`: literal asterisks now show.
  - `[x]​(url)` becomes a link.
  - `​# Head` becomes a heading.
- Healthy population: 6,945 plan.md and decisions.md files. 19 change under the new `clean`, and only by U+FEFF (9 files) and U+200B (10 files).

### A10: live host draw
- **NOT RUN.** The installed shawarma-companion 0.3.1 is enabled in the only signed-in config. Loading the head copy with `--plugin-dir` would load two mods with the same name, or I would have to disable the installed one. An empty config has no login.

### A11: research quotes
- **Verified in the binary:**
  - `oe`, `cDo`, `hxt`, `Zta`, `v_n`
  - `m` and `e0r` (`m` is the full 9-script class)
  - `x`
  - `this.renderers&&h.stdout.isTTY)q$l(FS())`
  - the CellSegmenter error text
  - `Bun v1.4.4`
  - `measure(h){…let T=oe(h)`
  - `Nr`, `G7n`, `bg`
  - `vTt=Object.freeze(...)`
  - `showHiddenCharactersEnabled??=…`
  - `` `<U+${…}>` ``
  - `jLs=[...]` (exact)
  - `h.showsHiddenCharacters?O6t(M)`
  - `F.showsHiddenCharacters=T.showsHiddenCharacters`
- **Paraphrased:**
  - `ih(h)=...replace(ofn,"�")`. The source is `function ih(h){return ZC.test(h)?h.replace(ofn,"�"):h`.
  - `LIe="…"`. The source is `var LIe="…"`.
- **Verified in the d.ts:** lines 13586–91, 16826–33, 9393–94, 11456, 2870 and 18511.
- **Verified in the UCD files:** EastAsianWidth 17 lines 19–27.
  - The mod's `WIDE` table equals the UCD 17 W/F list plus the default ranges exactly (0 differences either way).
  - `HIDDEN` equals Default_Ignorable_Code_Point plus the host's extras exactly.
  - `PREPENDED` holds U+11A3A, which is not Prepend in GraphemeBreakProperty 17. This is harmless, because it only sends more cases to the exact check.

## Flagged spike rules
- **Partition every way data reaches a changed line:**
  - The "mark" kind is only U+0301, which Bun counts as 0. That hides 1,388 marks Bun counts as 1.
  - No pair of VS16 with a spacing mark, and no pair of a prepend with a regional indicator.
  - The sketch's sweep leaves out the trivial step, the labels, a row with no ticket, and the context field.
- **Classifier over the healthy population:** the plan has none for `HIDDEN`. I ran one (19 of 6,945 files, only U+FEFF and U+200B). That population has no Indic, Persian or Sinhala text, where ZWJ and ZWNJ matter.
- **Follow state through the next read:** the pane's Markdown parser reads the cleaned text, and its structure changes (see A9).
- **Non-printing characters as escapes:** the patch and the probes hold no raw non-printing characters. Holds.

## Test values that are not independent
- **W7, `cellWidth('́') = 1`:** Bun says 0 and wcwidth says 0. The 1 comes from the mod's own "at least 1 cell" floor.
- **W7, Hangul L+V+T = 4:** copied from Bun. wcwidth says 2, and so does a terminal.
- **W5 and W6:** they encode the glue design and the property itself, and agree with the code by construction.

## Ticket items not mapped
- **The ticket's exact reproduction is not in the suite:** 41 columns, `"😀�… · run W1 …"`. W2 tests at 60 columns; only the probe covers 41.
- **The backstop does not cover phones.** Neither the sketch nor its tests set `maxLines={1}`. The d.ts (line 16831) says "A phone wraps a cut at the end all the same unless `maxLines` is set." W8 checks only the `wrap` prop.
- **No contract row or test for the pane's `clean` cost**, or for the pane's Markdown behaviour after `clean`.

## Queries that found nothing
- Only CJK, em-dash and similar characters appear in real titles. No wide, emoji or hidden character in 305 titles.
- No idempotence break and no hidden-character leftover in the plugin runtime.
- No `containing()` mismatch in the runtime.
- No lone surrogate created by a cut.
- No control or bidi character in any output.
- No `mayJoin` miss.
- No row width failure on the 5,225 emoji-test lines or on single code points.

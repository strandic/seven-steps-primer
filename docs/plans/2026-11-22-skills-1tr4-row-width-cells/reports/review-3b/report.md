## 3b code review: skills-1tr4 (the band row is measured in screen cells, and characters that draw nothing are dropped)

The head's diff equals `sketch/sketch.patch` line for line. I checked this by diffing the `+`/`-` lines of `git diff 1f961fb HEAD --relative=mods/shawarma-companion` against the sketch. The output was empty, so it printed `SAME`.

The unpatched control reads `318 pass / 0 fail / Ran 318 tests across 1 file. [15.20s]`. All 16 mutants are killed. I confirmed every patch took by diffing each mutant copy against the control. Where two mutants gave the same summary, I separated them by the `Received` value or by a probe, so none of the readings is a liveness failure.

Scratch folder: `/private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-3b/`. It holds the mutant patcher in `tools/mutate.py`, the runner in `tools/probe.sh <variant> <probe.test.tsx>`, and the outputs in `<mutant>.txt`.

### Mutant table

| name | patch as executed (into a copy of the head) | red tests observed | predicted | killed |
|---|---|---|---|---|
| m1-no-vs16 | deleted `if (cluster.indexOf('️') > 0) cells = Math.max(cells, 2 + marks)` | W7 (Received `[…,2,1,2,2,3]`: `—`U+FE0F 1, `क`U+FE0F`ा` 2) | W7 | yes |
| m2-no-min-1 | `return cells === 1 && HOST_PLUS_ONE.test(cluster) ? 2 : cells` | W7 (lone U+0301 → 0) | W7 | yes |
| m3-no-host-plus-one | `(HOST_PLUS_ONE.test(cluster) ? 2 : 1)` → `1` | W7 (`☝` → 1) | W7 | yes |
| m4-no-glue | `firstCluster(…) !== last` → `false` | W5 (`"🇯🇯🇵"`); probe: every glue gone, `가` joined | W5 | yes |
| m5-glue-only-after-drop | `dropped = changed` → `dropped = false` | W5 (`"؀a"`, the dropped-tag line only). The first run also had W14 red, under 4 parallel runs; the solo re-run gave W5 only, 317/1 | W5 | yes |
| m6-no-cap | `PART_UNITS = Infinity` | W9, W10, W12 | W9, W10, W12 | yes |
| m7-no-backstop | removed ` wrap="truncate-end"` (register.tsx) | W8 (`undefined`) | W8 | yes |
| m8-no-emoji-keep | `const emoji = ''` in keepVisible | W4 (`"🏴"`) | W4 | yes |
| m9-non-ascii-2 | clusterWidth per-code-point line → `cells += cp > 0x7e ? 2 : 1` (the planner's spelling) | W1, W2, W7, W11, plus 3 older tests: `band, more > plan dir missing: the row says so`, `cm2l C3`, `cm2l C10` (311/7) | W1, W2, W7 + "four older rowText tests" | yes. The count of 7 matches, but the split does not: W11 is red, and only 3 of the older tests are |
| m10-slice-cut | `headCells(text, room - 1)` → `text.slice(0, room - 1)` in `cut` | W1, W2, W11 (315/3) | W1, W2, W11 | yes |
| m11-ascii-skip-all | mayJoin without `\|\| PREPENDED.test(last)` | W5 (`"؀a"`). Probe: both prepend lines lose the space, so it differs from m5, which loses only the second | W5 | yes |
| m12-drop-joiners | HIDDEN `​` → `​-‍` | W15 (`"क्ष"`). The first run also had W14 red, under 3 parallel runs; the solo re-run gave W15 only, 317/1 | W15 | yes |
| m13-cut-not-on-cluster | `end = index` → `end = PART_UNITS` | W12 (`"…👨‍\ud83d…"`) | W12 | yes |
| m14-no-surrogate-repair | `const whole = text` | W13 (`"a\ud83db"`) | W13 | yes |
| m15-no-shown-format | dropped `\|\| SHOWN_FORMAT.test(ch)` | W7 (`…,1,2]`) | W7 | yes |
| m16-regional-at-start-only | `isWide(cp) \|\| REGIONAL.test(ch)` → `isWide(cp)` | W7 (`…,2,2]`) | W7 | yes |

### Invariants and §3, checked by execution

- **Idempotence, width and error surface:** I fuzzed 60,000 random strings from 63 unit kinds (lone surrogates, tags, selectors, joiners, prepends, Hangul fillers, controls, bidi controls, `\n`/`\r`), plus 60,000 random rows over widths 0–120 with labels, ctx, problem and ticket-named titles (`tools/fuzz.test.tsx`). Reading: `{"idem":0,"throws":0,"over":0,"lone":0,"ctl":0,"rowIdem":0,"n":60000}`. So `clean` is idempotent, `rowText` stays within `columns` cells, and nothing throws.
- **Large inputs:** 5 to 16 M-unit inputs of ZWSP, lone surrogates, regional indicators, marks and ZWJ chains, plus a single 1 M-unit cluster. None of them throws. `rowText` with a width below 1 gives `''`.
- **Signatures:** `cellWidth`, `PART_UNITS = 1024`, `mayJoin(last, next)`, `clean(text, keepNewlines = false)` and `rowText(row, columns, now)` all match §3.
- **HIDDEN:** I compared HIDDEN against Default_Ignorable_Code_Point plus the host list, less U+200C and U+200D, over every code point (`tools/hidden.test.tsx`). The 260 differences are exactly the selectors the code keeps on purpose after a visible base: U+180B–180D, U+180F, U+FE00–FE0F and U+E0100–E01EF (4 + 16 + 240).
- **Cluster joins across parts:** `cellWidth` is not additive across a cluster join. For example, `a`U+0600 followed by `👨🏻` measures 2 + 2 separately and 6 joined. I found 231 such pairs over 35⁴ cleaned pairs. This cannot happen inside the row, because every boundary between two parts is ASCII (` · `, `: `, a space), and the fuzz found 0 rows over the width. No finding.

### Findings

**F1, medium (breaks the "bounded" claim of §2 2c / A7 and §6 "bounded for the row"; no §3 line).** `part()` repairs lone surrogates on the whole input before it cuts at PART_UNITS. So `rowText`'s work grows linearly with the title.
- File: `mods/shawarma-companion/hooks/model.ts:436` (`const whole = text.replace(…)`). The doc comment at `:424-427` says "the work per row stays bounded however long a title … is", and test W10 is named "the work per row does not grow with the title".
- Repro: `tools/probe.sh control tools/cost.test.tsx` → `ascii@16000=0.95ms … ascii@16000000=37.57ms`, `lone@16000=2.20ms … lone@16000000=1269.45ms`. Separately, `tools/attack.test.tsx` gives `lone2M` rowMs 2098 (four parts of 2 M units each).
- Lone surrogates cannot come from UTF-8 files, so the realistic growth is about 2.3 ns per unit of ASCII or emoji.
- Fix, tried in the scratch copy `fix-slice`: `const whole = text.slice(0, PART_UNITS + 2).replace(…)`. Readings with it: `318 pass / 0 fail`, flat cost (`ascii@16000000=0.54ms`, `lone@16000000=0.93ms`), and the fuzz still at 0 on every count.
- Label: **APPLY**.

**F2, low (test reliability; no §3 line; a load flake can turn the gate's R1 read red).** W14's ratio threshold of 8 is crossed on the unchanged code under parallel load.
- Repro: `tools/probe.sh control tools/w14.test.tsx`, run alongside two other probe runs. The control's per-round 64k/16k ratios read `10.58 8.75 6.47 6.63 3.63 7.75 4.80 8.69`; run alone they read 2.9–5.5.
- W14 went red in the m5 and m12 runs under 3–4 parallel suites, and green when each was re-run alone. Neither mutant touches W14's code path.
- File: `tests/band.test.tsx:3536`.
- Label: **APPLY**. Either take the best of 5 with a warm-up, or move the threshold to about 12, which still sits below the ×16 of a quadratic pass. Otherwise **TICKET**, folded into S5's proposed bean on store-test timing under load.

**F3, low (claims check, README).** README line 79 says: "Where it cannot tell how wide the terminal draws a character, it counts more cells, not fewer". By ruling Q3, combining marks count 0, while Bun 1.3.11 counts some of them as 1.
- Repro: in `tools/attack.test.tsx`, `cellWidth('aؐ')` and `cellWidth('a֑')` read `1, 1`. `~/.bun/bin/bun bunprobe/a.ts` reads `Bun.stringWidth` = `2, 2` for the same strings.
- So for these marks the mod counts fewer cells than Bun 1.3.11. The backstop (`truncate-end`) cuts such a row's end instead.
- Label: **APPLY**, a wording fix, for example: "…counts more cells, not fewer, except for some accents, which it counts as none; then the end of the row may be cut".

**F4, low (claims check, test comment).** `tests/band.test.tsx:3482` says "From the contract (§3 2c)". The floors and the 2+1 rule are in §2 2a; §3 has no 2c.
- Label: **APPLY** (comment only).

**F5, info (§3 register.tsx "one prop … no other line").** The diff also adds the comment line `register.tsx:807`. It has no behavioural effect.
- Label: **DECLINE** (a comment only, in the house style for ticket notes).

**F6, low (README wording).** The README says hidden characters are kept "inside an emoji". The code keeps them only inside an RGI emoji that a cluster starts with. A non-RGI tag flag loses its tags.
- Repro: `clean('🏴\u{E0067}\u{E0062}\u{E0078}\u{E0078}\u{E007F}')` → `"🏴"` (`tools/attack.test.tsx`).
- The behaviour is defensible, since the host would draw the tags as nothing.
- Label: **DECLINE** (the row draws the same) or **APPLY** "inside a standard emoji".

**F7, info (no §3 line).** `rowText(row, NaN)` returns the full line plus `…`, 46 cells. The base returns `…`.
- Repro: `tools/probe.sh base tools/nan.test.tsx` vs `tools/probe.sh control tools/nan.test.tsx`.
- `bodyColumns` is an integer from the host.
- Label: **DECLINE** (the input cannot occur).

**Claims that hold** (checked by execution or by hand count):
- The hand counts in the W1, W2, W9, W11 and W12 comments.
- W7's Bun claims: `—`U+FE0F reads 2 and a lone U+0301 reads 0 in Bun 1.3.11.
- The doc comments of `clean`, `mayJoin`, `keepVisible`, `HIDDEN`, `clusterWidth`, `cut` and `part`.
- The other README sentences, including the example of two flags getting a space between them.

Summary: 16 of 16 mutants killed, and §3's lines hold (no throws, idempotent, within the width, signatures frozen). F1 to F4 are to apply: F1 (`part()` is not bounded in the input size; the slice-first fix is verified green) and three small fixes to tests and prose.

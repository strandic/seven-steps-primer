# skills-1tr4 · lane 3a (adversarial) report

I used scratch only: `/private/tmp/claude-502/-Users-jonathan-Documents-strandic-skills/48fdc7a9-5d2e-480b-83ab-531aff7e053f/scratchpad/review-3a/` (called `$S` below). I worked on copies of the mod at `$S/mod`, `$S/glue/m0..m3`, `$S/hostile/mod`, `$S/cost/mod`, `$S/confirm/mod`, `$S/tree-head` and `$S/tree-base`. I made no repo or worktree writes and touched no git state. I wrote no non-ASCII characters in sources: every test builds its characters from code-point numbers with `String.fromCodePoint`.

Test command used everywhere: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test <copy> > <file> 2>&1`, then grep.

## Oracle check (before running)
- The glue sweep and the hostile corpus are graded with Python `regex` 2.5.140 `\X`, not the runtime `Intl.Segmenter` that `clean` uses. The two do not share a parser, so this oracle is independent.
  - Its Unicode data is older. That produced exactly one artefact (U+11A3A, below), which I cross-checked with Bun's segmenter.
- The width stand-in is public Bun 1.3.11 `Bun.stringWidth`, plus the host's m-class and e0r extra cells. It is the same stand-in as `grade3.js` and independent of `cellWidth`.
- §3's own bound ("at most `columns` cells by `cellWidth`") is graded by `cellWidth` itself. That grade only shows the code does what it says. It cannot show the row fits the host. I graded it against the stand-in as well.

## Lines

**Baseline suite on the HEAD copy**
- Run 1: `317 pass / 1 fail / Ran 318`. The failure was `R3-3 only the more-row … 15 s check still runs`, which ran while four glue sweeps loaded the CPU.
- Unloaded re-run: `318 pass / 0 fail / Ran 318 tests across 1 file. [14.48s]`.
- Verdict: green. This is another load flake for S5's proposed bean, alongside Q6-3 and Q6-4.

**A5 part 2 (was NOT RUN) — now RUN to completion**
- What I ran: every code point U+0000–U+10FFFF (less surrogates), then one of 3 hidden characters (U+200B, U+E0020, U+034F), then one of 22 non-ASCII partners (one per break class: Extend, SpacingMark, ZWJ, ZWNJ, RI, L/V/T/LV/LVT, ExtPict, modifier, InCB consonant, virama, Prepend, U+0E33, U+20E3, U+FFFD, `…`, `é`, CJK).
  - Split into four files, each under 600 s: 285 s, 300 s, 276 s and 352 s. All four `(pass)`.
  - 73,396,224 `clean` calls in total.
- Grader: `python3 $S/glue/grade.py out0..3.txt`. Reading:
  - `ok_nospace 64,214,094`
  - `ok_space 8,900,712`
  - `false_split 0`
  - `MISS_join_no_glue 42`: all on U+11A3A, which is Prepend in Python regex's older data and not Prepend in Unicode 17. Bun's segmenter gives `[...seg.segment("\u{11A3A}a")].length = 2`. This is an oracle artefact, not a miss.
  - `glue_fails_to_separate 216`: this is finding F1.
  - 281,160 other outputs, where the left code point is itself hidden or a control. Their visible text matched the expectation (0 mismatches).
- Verdict: `mayJoin` and the glue miss no join. F1 is the one gap.

**Hostile corpus (own)**
- Corpus: 72 kinds, including:
  - lone surrogate halves, the family, the England tag flag, RI halves, keycap, ❤️ / bare ❤
  - Hangul L/V/T/LV and all four fillers, three prepends
  - every hidden class (ZWSP, BOM, SHY, CGJ, tags, E0001/E0002, VS1/15/16/17, U+180B/180E, U+2060, U+1D173, U+1BCA0, U+FFF9, U+13430, U+1107F)
  - ZWJ/ZWNJ, controls, U+202E, U+2028, `·`
- Sizes: all 5,184 length-2 sequences plus random length 3–9, 200,000 inputs in all. Rows: 50,000 inputs × 4 row shapes × 12 widths (0, 1, 2, 3, 5, 13, 21, 30, 41, 60, 80, 100000).
- `clean` (both modes), graded by `python3 $S/hostile/grade.py`:
  - errs 0; not idempotent 0
  - visible characters changed, dropped or added: 0
  - hidden characters kept outside the allowed cases: 0
  - controls left: 0
  - splits: 4, all Hangul L + filler + T inside one source cluster (info I2)
  - joins: 1,638, every one F1's pattern (prepend + glue space + mark)
- `rowText`, graded by `python3 $S/hostile/growe.py`:
  - errs 0, lone surrogates 0, controls 0
  - over `cellWidth` 0
  - Shapes 0 and 3 checked against a structural oracle (full row; title cut at a `\X` boundary then `…`; line end cut at a `\X` boundary then `…`): 0 bad, other than the 12,500 width-0 rows, which correctly give `''`.
  - So no visible character appears before `…` that the source lacked, and no cut falls inside a cluster.
- Stand-in check, `bun $S/hostile/stand.js stand.jsonl`: `rows 550000 over 4036`. Of these, 3,540 involve U+180B–180F (F2) and 496 are F3 cases.
- Verdict: §3 holds (no throws, at most `columns` by `cellWidth`). The §6 "joined" wording is touched by F1. The stand-in bound is broken by F2 and F3.

**§6 stall (own)**
- What I ran: `$S/cost/mod/tests/c.test.tsx`, `clean(…, true)` at 16k / 64k / 256k units, best of 3, over 11 hostile shapes:
  - long Extend clusters, Hangul L runs, RI runs, hidden characters inside one huge cluster
  - ZWJ+CGJ chains, conjunct chains, prepend/ZWSP/mark, selector and tag floods
- Reading: every ratio is about 4× per 4× input. The worst is `zwjChainCgj` at 11.7 / 46.7 / 242.2 ms, about 0.95 µs per unit, inside D2's figure.
- `rowText` with all four parts hostile (64k units each): at most 7.2 ms. That is bounded, but above the brief's "at most 1.6 ms" reading, which was taken on other inputs.
- Verdict: no stall, linear.

**Planner re-run**
- `TMPDIR=$S python3 sketch/gate.py r3 $S/tree-head` gives `R3 rows 968000/968000 bad 0`.
- `gate.py r2 $S/tree-head $S/tree-base` gives `R2 titles 7 rows 35/35 differ 0` (7 titles now, against the brief's 6).
- Verdict: both reproduce. R3's corpus has no U+180B–180F and no prepend+keycap kind, which is why it misses F2 and F3.

**A10 and the Partition table's live-draw row: NOT RUN**
- The only signed-in config (`~/.claude-personal`) has the installed shawarma-companion enabled. Loading the HEAD copy with `--plugin-dir` would load a second mod of the same name, which the brief forbids, and an empty config has no login.
- Stand-in evidence:
  - W8 checks the `wrap="truncate-end"` prop.
  - The research report (line 173) says the host wraps on U+180B. It counts the character as 1, which bears on F2.

**A1, A2, A3, A5 part 1 (enumerate rows)**
- I did not re-run these on their own account: the orchestrator's diff shows the implementation is the executed sketch.
- F2 and F3 fall outside A3's kind set.

## Findings

**F1 · own · low · the glue space does not separate when a prepended mark comes before and a mark comes after**
- What happens: after a prepended mark (U+0600–0605, U+06DD, U+0D4E, U+111C2, 27 code points in all), a dropped character, then an Extend, SpacingMark, ZWJ/ZWNJ, emoji modifier or U+20E3, the `' '` that D4 puts in joins both sides.
  - UAX #29 rule GB9b joins a prepended mark to the character after it.
  - Rules GB9 and GB9a join a following Extend or SpacingMark to the space.
  - So the output is one cluster where the source drew three.
- Reproduction (`$S/confirm/mod/tests/k.test.tsx`, runtime):
  - `clean("؀​́")` gives `600.20.301`. Runtime clusters: `["600.20.301"]`. Source clusters: `["600","200b","301"]`.
  - The same holds for `d4e.200b.93e`, `600.200b.1f3fd` and `111c2.2060.94d`.
- Location: `hooks/model.ts:216`. The glue checks only that `last` does not join `piece`, never that `last + ' ' + piece` stays apart.
- Impact:
  - It touches §6's "joined" wording in a narrow sense: a cluster join with no different letter shown.
  - Without the glue the result would be one cluster too, so this is no worse than the base.
  - Width is unaffected: `cellWidth` counts the cluster as 1 + 1 + 1.
  - It does not break §3.

**F2 · own · medium · Mongolian free variation selectors are kept but counted 0, while the host counts 1 (a regression against the base)**
- What happens: `SELECTOR` keeps U+180B–180D and U+180F after a visible start, and `clusterWidth` counts them 0 through `ZERO`. Bun 1.3.11 counts each one as 1 cell. The research report already sources this: its table gives U+180B as 1, and line 173 says the host wraps on U+180B.
- Reproduction (runtime, title `ᠠ᠋`×20 at 60 columns):
  - HEAD row: `cellWidth` 60, stand-in 71 cells, 11 cells too wide.
  - Base row on the same input: stand-in 60 cells, which fits. The base counted each of these code points as 1 unit, and 1 unit matches Bun's 1 cell.
  - A title `a` + 40×U+180B + `b`: `cellWidth` 50, stand-in 90.
  - Bun widths: `bw("ᠠ᠋") = 2`; `cellWidth` gives 1.
- Location: `hooks/model.ts:281` (SELECTOR) and `:319–330` (clusterWidth).
- Impact:
  - It breaks the README sentence "it counts more cells, not fewer", and R3's "0 wider than the stand-in" claim, for this input class.
  - It hits real Mongolian text, not only hostile input.
  - The truncate-end backstop then cuts the row's end (`· 3 decisions` is lost) instead of wrapping it. A phone wraps it (D3).
  - In the host's marker mode, each kept selector may draw as `<U+180B>` (8 cells). Whether the mod's text gets marker mode is unsourced.
  - §3's bound by `cellWidth` still holds.

**F3 · own · low · other clusters measured 1 short of the stand-in (all hostile, 496 rows)**
Most common clusters, from `$S/hostile/stand3.js`:

| cluster | `cellWidth` | stand-in |
|---|---|---|
| prepend + keycap (`111c2.31.fe0f.20e3`, 88 rows; `d4e.31.fe0f.20e3`, 77 rows) | 2 | 3 (Bun alone gives 3) |
| host-plus-one + spacing mark (`17a4.93e`, 80 rows; `261d.93e`, 69 rows) | 2 | 3 (Bun 1 + m 1 + e0r 1) |
| dangling `2764.200d` (61 rows) | 1 | 2 |
| lone spacing mark + VS15 `93e.fe0e` (19 rows) | 1 | 2 |

- Reproduction: `cellWidth("ൎ1️⃣") = 2` against `Bun.stringWidth = 3`.
- Location: `hooks/model.ts:319–330`. The U+FE0F floor ignores a prepend before the keycap. The host-plus-one rule applies only when the sum is 1.
- Impact: same kind as F2, so the backstop applies. It breaks the stand-in bound only. It does not break §3, and it shows no false text.

**I1 · info · `rowText(row, NaN)`**
- HEAD returns the whole line plus `…` (46 units); the base returns `…`.
- `bodyColumns` is typed `number` in `claude-code.d.ts` and comes from the host, so this cannot be reached today. It is not a finding.

**I2 · listed (A5 note) · info · Hangul filler inside one cluster**
- `clean("ᄀᅠᆨ")` gives `1100.11a8`, which is two clusters.
- `clean("ᄀᅟᅡ")` gives `1100.1161`, the syllable 가.
- Both changes happen inside one source cluster. No visible character is added or lost.

## Summary
3 findings (F1, F2, F3), all `own`; none breaks a §3 line. F2 is a regression from the base: the backstop must cut real Mongolian rows, against the README's "more cells, not fewer" and R3's stand-in claim. F1 touches the "joined" wording of the §6 worst impact (a cluster join only, no false letter). F3 breaks only the stand-in bound. A5 part 2 now has a complete reading (73.4M calls, 0 real misses, 0 false splits), and the planner's R2 and R3 re-run green. A10 and the live-draw row stay NOT RUN.

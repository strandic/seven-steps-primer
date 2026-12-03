# skills-1tr4 — the companion row is measured in screen cells, and characters that draw nothing are left out

Ticket `skills-1tr4` (no siblings folded) · authority: the owner's rulings Q1, Q2 (design interview), Q3, Q4, D1, D2, D3, D4, D5, D6 (plan ending) in [decisions.md](decisions.md), 2026-11-22 · planned 2026-11-22 (claude-opus-5-5; skill 0.11.0) at base `1f961fb plan(skills-1tr4): research lane, design interview Q1-Q2 ruled, sketch in progress` (the mod's files are the same as at `c3c525d`, companion 0.3.3) · proposed branch `fix/1tr4-row-cells` in `.worktrees/1tr4`, PR + squash; version: the next one after main at merge time, read at Wave 4 (the orchestrator gives 0.3.4 to whichever of skills-oz54 and skills-1tr4 opens its PR first). Lessons read: none in the tagged `- Lesson (<tag>)` format (`grep -n '^- Lesson (' docs/plans/lessons.md` prints nothing, exit 1). The untagged lessons in that file were read: skills-v2tm containment through links `no: the change follows no path`; skills-v2tm oracle from the contract's words `matches §4` (each expected row is a hand count written beside its test); skills-v2tm mutants per round `matches §7` (sixteen mutants on the sketch's own lines); skills-bnbu stated waits `no: the change adds no wait`; skills-bnbu docs words against values `matches §2` (the README names the exact characters kept: U+200C, U+200D, a variation selector); skills-cm2l catches on the path `no: the change adds no catch`; skills-cm2l comments a change makes false `matches §2` (the sketch rewrites the doc comments of `clean`, `cut`, `rowText` and the README row paragraph); skills-cm2l version at the gate `matches the header` (version read at Wave 4); skills-lhwh trivial note shape `no: briefed`; skills-lhwh `--base` for check_pr `matches §5` (Wave 4 passes `--base origin/main`).

## 1. What (the defect or goal, measured)

The band row is cut to `bodyColumns` by counting UTF-16 code units, and the host lays it out in screen cells.

- `cut` (`mods/shawarma-companion/hooks/model.ts:277`) and `fit` (`:289`) measure with `.length` and cut with `.slice()`. On the base, a Japanese title at 60 columns gives a row of 60 units and 71 cells (Python wcwidth 0.2.13); at 80 columns, 71 units and 94 cells. The host's `<Text>` (`hooks/register.tsx:807`, no `wrap` prop) then wraps it onto a second line.
- `.slice()` cuts through a surrogate pair: at 60 columns an emoji title ends in a lone `\uD83D` before `…`; with no ticket at 41 columns, the ticket's own case, the row reads `😀` U+FFFD `… · run W1 · since 14:00 · 3 decisions` (test W11 on the base).
- `clean` (`:199`) turns controls, bidi controls (U+202E included, the pi0y F5 fix) and U+2028/U+2029 into spaces. It lets U+200B, U+FEFF, U+FFF9 and the other characters that draw nothing through. The host draws them as nothing by default and as a `<U+XXXX>` marker, 8 cells, in its show-hidden-characters mode.

The host measures with its internal Bun `stringWidth` (ambiguous narrow) plus extra cells, and its `wrap="truncate-end"` cuts with that same measure. The mod runtime has no `Bun`; it has `Intl.Segmenter` and Unicode 17 regex data (§2 Sources).

## 2. The design

The whole change is a patch beside this brief: [sketch/sketch.patch](sketch/sketch.patch), paths relative to `mods/shawarma-companion/` (`hooks/model.ts`, `hooks/register.tsx`, `tests/band.test.tsx`, `README.md`). `EXECUTED (inputs: the Partition rows below; the suite on the sketch, R1–R3 in §5, the attack lane's A1–A11)`. Copy it as it is; §3 freezes its shapes. CHANGELOG and `plugin.json` are written at run time, after the rebase (house coordination: no version in the plan).

- **2a** `cellWidth(text)`: the sum over the grapheme clusters of `Intl.Segmenter` of `clusterWidth`. A cluster that starts with an RGI emoji, a keycap or a regional indicator is 2; every other code point adds 2 when East_Asian_Width is W or F at Unicode 17.0.0 (the `WIDE` table, unassigned CJK defaults included) or when it is a regional indicator, 1 for a spacing mark or a visible prepended mark (`SHOWN_FORMAT`), 0 for another non-spacing mark, format or ignorable character, 1 for any other. A cluster is at least 1, at least 2 plus its spacing marks when it holds U+FE0F after its start, and 2 when it sums to 1 and holds a character the host adds a cell to (`HOST_PLUS_ONE`). Combining marks stay 0 (Q3).
- **2b** `headCells(text, room)`: the longest run of whole clusters that fits `room` cells. `cut` and `fit` use it, with `…` (1 cell) after a cut; nothing is cut inside a cluster.
- **2c** `part(text)`: a lone surrogate half becomes U+FFFD; a part longer than `PART_UNITS` = 1024 units is cut at the last cluster boundary at or before unit 1024, then `…` (D1); then `clean`.
- **2d** `rowText` cleans every part (ticket, title, step, problem) with `part` before it measures, and measures with `cellWidth`; the order of cutting (title, then problem, then the line's end) is the base's.
- **2e** `clean`: after the base's spaces, the characters that draw nothing (`HIDDEN`: Default_Ignorable_Code_Point plus U+FFF9–FFFB, U+1107F, U+13430–1343F, U+16FE4, less U+200C and U+200D, Q2 and Q4) are dropped, except an RGI emoji a cluster starts with and a variation selector after a visible start. Only the clusters holding such a character are touched (`containing`); the text between them is copied.
- **2f** Where a dropped character, or a cluster that lost characters, would let the next cluster join the one before (`mayJoin`, then an exact segmenter check of the last cluster plus the next code point), `clean` puts a space there (D4).
- **2g** `register.tsx`: the row's `<Text>` gets `wrap="truncate-end"` (Q1), so a row the mod measured short is cut at its end by the host, never wrapped. No `maxLines` (D3).
- **2h** README: the row paragraph says how the width is counted, that the title may be cut a little early, the backstop, and which characters are left out or kept.

Rejected options: measuring every non-ASCII code point as 2, letting the host cut alone, no backstop (Q1); turning dropped characters into spaces, keeping them (Q2); counting the combining marks Bun 1.3.11 counts as 1 (Q3); keeping a joiner only inside emoji (Q4).

**Sources** (plan step 1; research report `reports/research/report.md`, re-read by the attack lane, `reports/attack/report.md` §A11):

| sentence (§ · label) | source (URL or `path:line@version`) | verbatim quote | attack-lane re-read (verified · paraphrased · not found) |
|---|---|---|---|
| §1 the host's measure | Claude Code binary `@2.1.330`, chunk near byte 288,996,000 | `function oe(e){return cDo(e)+hxt(e)}function cDo(e){return Bun.stringWidth(e,M)}` | verified |
| §1 truncate-end cuts by that measure | same binary, near byte 312,27x,xxx | `function Nr(h,v,T){let M=gxt(h,v,T);while(T>v&&oe(M)>T-v)T--,M=gxt(h,v,T);return M}` | verified |
| §2 2a the host's extra cells | same binary | `function Zta(e,u){return Math.max(Math.min(e.split(m).length-1,A)+Number(u===1&&e0r.test(e)),a&&x.test(e)?(a(e)??0)-u:0)}` | verified |
| §1 the host's hidden list and marker mode | same binary | `var jLs=[[173,173],[847,847],…,[917504,921599]]`; `` `<U+${e.toString(16).toUpperCase().padStart(4,"0")}>` `` | verified |
| §2 2g a wider tree wraps or truncates as its Text says | `claude-code.d.ts:13586-13591@2.1.330` | "A wider tree wraps or truncates as its Text props say" | verified |
| §2 2g D3 a phone wraps a cut row | `claude-code.d.ts:16826-16833@2.1.330` | "A phone wraps a cut at the end all the same unless `maxLines` is set." | verified |
| §1 a slice through an emoji draws U+FFFD | `claude-code.d.ts:9393@2.1.330` | "An unpaired surrogate half (a `.slice()` through an emoji) is drawn as U+FFFD" | verified |
| §2 2a the wide table | `https://www.unicode.org/Public/17.0.0/ucd/EastAsianWidth.txt` lines 19-27 | "The unassigned code points in the following blocks default to "W"" | verified (WIDE equals the W/F list plus the defaults, 0 differences) |
| §2 2a ambiguous is narrow | `https://www.unicode.org/reports/tr11` (UAX #11) | "If the context cannot be established reliably, they should be treated as narrow characters by default." | verified |
| §2 2a keycaps | `https://www.unicode.org/reports/tr51` (UTS #51) | `emoji_keycap_sequence := [0-9#*] \x{FE0F 20E3}` | verified |
| §2 2f the clusters a drop can join | `https://www.unicode.org/reports/tr29` (UAX #29) | "General_Category = Format … and not U+200C … and not U+200D … and not Prepended_Concatenation_Mark = Yes" | verified |

**Partition** (spike q2) — per changed line:

| kind | who writes it / how it reaches the line | executed case | reading |
|---|---|---|---|
| every single code point | a title, ticket, step or path holding it | A1: U+0000–U+10FFFF less surrogates, cleaned then measured | 1,111,080 equal to the Bun stand-in, 984 above, 0 below |
| every emoji spelling | an emoji in a title | A2: the 5,225 lines of emoji-test.txt 17.0.0 | 5,195 equal, 30 above, 0 below; with Q4, 0 lines changed by `clean` |
| length-3 sequences of 20 unit kinds × 8 row shapes × 15 widths | the marker's ticket (file name), the plan.md title line, the marker's step line, a problem path, a malformed marker, no ticket, every field at once with labels and ctx | R3: 968,000 rows | 0 wider than the stand-in, 0 wider than the segmenter-free bound, 0 lone surrogates, 0 controls, 0 hidden characters left, 0 not idempotent |
| a mark after a base, and a prepended mark before one, every code point | text in another script | lane A3 extension | 1,388 combining marks 1 below Bun 1.3.11 (Q3: kept 0); the visible prepended marks and a regional indicator after a prepend now counted (fixed in 2a) |
| a part longer than 1024 units | a long or hostile plan.md first line, marker or path | W9, W12, lane A6 (family, flag, Hangul L+V, `é`, keycap, tag flag, skin tone at the cut) | the cut falls between clusters; `…` after |
| a lone surrogate half | none from UTF-8 files; a caller | W13, lane A4 | U+FFFD |
| a dropped character between two clusters that would join | text holding U+200B etc. next to marks, flags, Hangul, prepended marks, conjuncts | W5; lane A5 spot cases; `join.test.tsx` (every code point before each printable ASCII character) | a space stands in; `mayJoin` misses 0 of 2,565 joins |
| the joiners U+200C, U+200D | Indic, Persian, emoji sequences | W15; Q4 reading | kept |
| widths 0–5, 8, 13, 21, 30, 34, 40, 41, 44, 60, 120, 200 | `bodyColumns` | R3, W1–W12, R2 | never wider than the width |
| real titles | this repo's plan.md files; every plan.md on this machine (aggregate) | R2; lane A8 | 0 rows differ from the base (45 and 1,525 rows) |
| the pane's text through `clean(…, true)` | plan.md §1, §9, decisions.md | lane A9 | every `\n` kept; only hidden characters removed (D5 for the Markdown effect) |
| cost of `rowText` and `clean` by input size | a long title; a long plan section | `cost.test.tsx`, W10, W14, lane A7 | `rowText` bounded (at most 1.6 ms); `clean` linear, worst 2.2–2.6 µs per unit (D2) |
| the live host draw | the real terminal | lane A10 | NOT RUN (an installed copy of the mod is enabled in the only signed-in config; loading a second copy would load two mods of one name) |

**Attack readings** (one per §7 line):

- A1 → 1,111,080 equal, 984 above, 0 below the stand-in. Holds; pinned by W7.
- A2 → 5,195 equal, 30 above, 0 below; 1,053 lines changed by `clean` under the first sketch, 0 under Q4. Changed 2e (Q4); holds; pinned by W15.
- A3 → the lane's widened sweep found 204 rows over (U+FE0F with a spacing mark) and the extension found visible prepended marks and a prepend before a regional indicator short. Changed 2a; R3 on the changed sketch reads 0 bad of 968,000; pinned by W7.
- A4 → 0 not idempotent in 329,160 inputs in the runtime; a lone surrogate passed through. Changed 2c; pinned by W6, W13.
- A5 → `mayJoin` misses 0 of 2,565 joins; part 2 NOT RUN to completion (the runner's 600 s file limit); spot cases hold. Pinned by W5.
- A6 → the 1024-unit cut split clusters (`👨…` from a family). Changed 2c; pinned by W12.
- A7 → `rowText` bounded, at most 1.6 ms; `clean` linear, worst 2.2–2.6 µs per unit. Accepted by D2; pinned by W10, W14.
- A8 → 0 rows differ (45 rows here, 1,525 on this machine). Holds; R2.
- A9 → every `\n` kept; Markdown structure can change. Accepted by D5.
- A10 → NOT RUN (see the Partition row).
- A11 → every quote verified; two paraphrased (`ih`, `LIe`), none not found.

**What the planner saw** — spike findings that did not stop the plan:

- S1 The host's terminal probe can widen a joined emoji (`🧑`U+200D`🌾` is 2 to 6 cells by terminal); the mod counts 2. Q1's backstop cuts such a row's end; a phone wraps it (D3).
- S2 Bun 1.3.11 counts Emoji 16 and 17 characters (U+1FAE9, U+1FAEA) as 1 cell; the mod counts 2, as Unicode 17 says. The title is cut one cell early; never wider.
- S3 Q3: 1,388 combining marks after a base count 0 in the mod and 1 in Bun 1.3.11; the host's Bun 1.4.4 is unsourced. Such a row may lose its end to `…`.
- S4 `clean` relies on `Segmenter.containing()` agreeing with iteration: it does in this runtime (all 56³ strings, lane A4); public Bun 1.3.11 disagrees on 19 inputs.
- S5 Pre-existing, seen during the spike (D6): store tests Q6-3 and Q6-4 failed once each while heavy probes ran (green on plain runs); one band file run was killed at 600 s with no test run (re-run: `318 pass` in 15.6 s); `claude plugin test` loses its last output read through a pipe (the gate script writes to a file). Proposed bean: the store tests' timing under load.
- S6 The PREPENDED list in `mayJoin` is the Prepend class of Unicode 17 (GraphemeBreakProperty), from U+0600 to U+11F02; a missing member would skip the exact check before an ASCII character only; `join.test.tsx` reads 0 misses.

## 3. Contract (frozen)

| file | owner | change |
|---|---|---|
| `mods/shawarma-companion/hooks/model.ts` | implementer | 2a: `export function cellWidth(text: string): number`; 2b; 2c: `export const PART_UNITS = 1024`; 2d: `rowText(row, columns, now)` signature unchanged, its output at most `columns` cells by `cellWidth` (A3, R3); 2e, 2f: `clean(text, keepNewlines)` signature unchanged, idempotent (A4); `export function mayJoin(last: string, next: string): boolean` |
| `mods/shawarma-companion/hooks/register.tsx` | implementer | 2g: one prop, `wrap="truncate-end"`, on the row's `<Text>`; no other line |
| `mods/shawarma-companion/tests/band.test.tsx` | implementer | §4, one new block at the file's end |
| `mods/shawarma-companion/README.md` | implementer | 2h, the row paragraph only |
| `mods/shawarma-companion/CHANGELOG.md`, `.claude-plugin/plugin.json` | implementer | at Wave 4, after the rebase: the next version after main, Fixed |

Functions touched (for the other companion streams): `clean`, `cut`, `rowText` (changed); `cellWidth`, `clusterWidth`, `headCells`, `part`, `keepVisible`, `mayJoin`, `firstCluster`, `lastCluster`, `isWide` (new) in `model.ts`; the row `<Text>` in the `AbovePrompt` render of `register.tsx`.

Error surface: none added (A1, A3, A4). `cellWidth`, `clean` and `rowText` do not throw on any string (A1–A4, R3); a width below 1 gives `''` as on the base.

## 4. Tests

All in `mods/shawarma-companion/tests/band.test.tsx`, block `skills-1tr4: the row is measured in screen cells (Q1); characters that draw nothing are dropped (Q2)`. Synthetic data only. Run: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test mods/shawarma-companion`. Expected values are hand counts written beside each test (60 columns: body 34 cells, ticket 8, so the title gets 15).

- **W1** *red* — a CJK title at 60 columns: `skills-x — 漢字のタイ… · run W1 · since 14:00 · 3 decisions`. Base: `Received: "skills-x — 漢字のタイトルがとても… · run W1 · since 14:00 · 3 decisions"`.
- **W2** *red* — 20 emoji at 60 columns: five whole emoji then `…`. Base: `Received: "skills-x — 😀😀😀😀😀\ud83d… · run W1 · since 14:00 · 3 decisions"`.
- **W3** *red* — `clean` drops U+200B, U+FEFF, U+FFF9, a tag, U+00AD, U+2060; keeps `\n` when asked. Base: the characters kept.
- **W4** *red* — `clean` keeps an RGI family, the England tag-sequence flag, U+2764 U+FE0F, an ideographic variation selector; drops a selector with nothing before it. Base: `Received: "️a"` (U+FE0F kept).
- **W5** *red* — a dropped U+200B never joins its neighbours: a split flag, a family and a mark, Hangul L and V, a prepended mark and `a` (after U+200B, and after a dropped tag) get a space; `a`U+200B`b` gives `ab`. Base: `Received: "🇯`U+200B`🇯🇵"`.
- **W6** *guard* — `clean` twice equals once on every length-3 sequence of 18 kinds, with and without `keepNewlines`.
- **W7** *red* — `cellWidth` of 21 hand-counted clusters (UAX #11, UTS #51, the host's extra cells, §3 2a's floors). Base: `Received: "no cellWidth"`.
- **W8** *red* — the band row's `<Text>` has `wrap: 'truncate-end'`. Base: `Received: undefined`.
- **W9** *red* — a title of 2,000 U+200B and `tail` reads only to `PART_UNITS`: `skills-x — … · …`. Base: the 2,000 characters kept.
- **W10** *guard* — `rowText` work at 64,000 units is under 2× its work at 16,000 (best of 5).
- **W11** *red* — the ticket's case: no ticket, 41 columns: `😀… · run W1 · since 14:00 · 3 decisions`. Base: `Received: "😀\ud83d… · run W1 · since 14:00 · 3 decisions"`.
- **W12** *red* — the 1024-unit cut falls before a family that spans it. Base: the hidden run kept.
- **W13** *red* — a lone surrogate half draws as U+FFFD. Base: `Received: "skills-x — a\ud83db · …"`.
- **W14** *guard* — `clean` work at 64,000 units of regional indicators and U+200B is under 8× its work at 16,000 (best of 3).
- **W15** *guard* — `clean` keeps U+200C and U+200D (an Indic half form, a Persian non-join, a non-RGI emoji sequence, at a start and an end).
- Guards already in the file and green before and after: `rowText cuts the title first, never past columns`, `F10 rowText: the title and problem are cut before the ticket`, `clean and redSet`, `clean blanks C1 controls`, `F5 clean blanks bidi controls`, `N6 clean blanks U+2028 and U+2029`.

**Existing tests that change** (plan step 2): none. The suite with the sketch and every new test in reads `318 pass` / `0 fail` / `Ran 318 tests across 1 file.`

| test | why it breaks | new expectation | reading on the tests-commit tree (executed) |
|---|---|---|---|
| none | — | — | — |

Predicted red set on the tests commit (the final test file on the base modules, pasted): **`307 pass` / `11 fail` / `Ran 318 tests across 1 file.`** — W1, W2, W3, W4, W5, W7, W8, W9, W11, W12, W13; guards green.

## 5. Accept gate

- suite, lint and review per run steps 3–4; lint is `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin validate mods/shawarma-companion` (sketch: `✔ Validation passed`, as on the base; with the `v` flag written as a regex literal it read `error TS1501: This regular expression flag is only available when targeting 'es2024' or later.`, so the sketch builds that regex at run time) and `~/.npm-global/bin/tsc -p <tsconfig>` (tsc 6.0.3) on a copy of the mod's tsconfig outside the repo whose `files` names `plugin-authoring/types/claude-code.d.ts@2.1.330` (sketch: exit 0, no output)
- live-data run: R2 over this repository's plan.md titles, read-only, aggregate; the live host draw is `DRY-RUN ON STAND-IN` (the Bun host stand-in of R3; lane A10 NOT RUN), said in the PR
- rules:
  - **R1** mod suite: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test mods/shawarma-companion`, reading the `N pass`, `M fail` and `Ran N tests` lines, `<graded>/<expected>` = ran / 318. Dataset: the synthetic tests of `tests/band.test.tsx`, read in aggregate; W1–W15 bind. Settle: read once on the final commit. PASS: `failed: 0` (the `0 fail` line) and ran ≥ 318. Dry-run reading with the fix patched in (`.worktrees/1tr4-spike`): `318 pass` / `0 fail` / `Ran 318 tests across 1 file.`. FAIL reading on the nearest wrong fix (cut by `.slice()` on the cell count, mutant m10): `315 pass` / `3 fail` (W1, W2, W11); on the base modules: `307 pass` / `11 fail` / `Ran 318 tests across 1 file.`. Cannot run: a missing folder reads `claude plugin test: /nonexistent-dir: no such plugin folder`, no `pass` line — which differs from PASS.
  - **R2** real titles drawn as on the base: `python3 docs/plans/2026-11-22-skills-1tr4-row-width-cells/sketch/gate.py r2 <tree> <base tree>`, reading `R2 titles <t> rows <graded>/<expected> differ <d>`. Dataset: the first line of every `docs/plans/**/plan.md` in `<tree>`, at 40, 60, 80, 120 and 200 columns, read in aggregate; the em-dash titles bind. Settle: read once on the final commit, base tree = `origin/main` at Wave 0. PASS: `differ 0` and graded = expected > 0. Dry-run reading (`.worktrees/1tr4-spike` against `.worktrees/1tr4-base`): `R2 titles 6 rows 30/30 differ 0`. FAIL reading on the nearest wrong fix (every non-ASCII code point 2 cells, mutant m9): `R2 titles 6 rows 30/30 differ 19`. Cannot run: a base tree that does not exist reads a `FileNotFoundError` trace and no `R2 titles` line — which differs from PASS.
  - **R3** no row wider than the host stand-in: `python3 docs/plans/2026-11-22-skills-1tr4-row-width-cells/sketch/gate.py r3 <tree>`, reading `R3 rows <graded>/968000 bad <n>` and the `over`, `overUpper`, `lone`, `ctl`, `hidden`, `clean2` counts; needs bun 1.3.11 at `~/.bun/bin/bun`. Dataset: `sketch/probes/sweep3.test.tsx`, every length-3 sequence of 20 unit kinds × 8 row shapes × 15 widths, read in aggregate; the CJK, VS16 and spacing-mark rows bind. Settle: read once on the final commit. PASS: `bad 0` and graded = 968,000. Dry-run reading (`.worktrees/1tr4-spike`): `R3 rows 968000/968000 bad 0`. FAIL reading on the nearest wrong fix (no U+FE0F rule, mutant m1): `R3 rows 968000/968000 bad 9489` (over 4,861); on the base modules: `R3 rows 968000/968000 bad 173637` (over 26,188, lone 22,759, hidden 101,956). Cannot run: output read short reads `R3 cannot run: graded 0/968000 rows (the probe's output was cut or did not parse)` (executed through a pipe before the gate wrote to a file) — which differs from PASS.
- orchestrator follow-ups: rebase on main before Wave 4 and take the next version; after merge, the owner reinstalls the mod (no session in this plan reinstalls it); bean proposed in S5.

## 6. Worst impact

A row that draws false text: a different flag, a joined syllable or a dropped visible character from `clean`, or a visible character before `…` that the source did not have — or a band or pane draw stalled by a hostile plan.md (bounded for the row; linear for the pane, D2). ⇒ adversarial lane.

## 7. Lanes

| lane | files | done when |
|---|---|---|
| 3a adversarial | read-only, scratch dir | §6's worst impact and §3's error surface, by attacks of the lane's own design · the `NOT RUN` lines A5 part 2, A10, the Partition table's live-draw row, a planner re-run included · the hostile corpus · the `enumerate:` rows not pinned as §4 tests A1, A2, A3, A5, only where the implementation differs from §2's executed sketch (the orchestrator pastes the diff); executed, each finding with a reproduction and marked `listed` or `own` |
| 3b code review | read-only, scratch dir | the `mutant:` rows below · invariants and this brief · claims check on prose · §3's error surface, by attacks of its own |

Attack lines (plan time, `reports/attack/report.md`):

- A1 enumerate: every code point U+0000–U+10FFFF less surrogates, alone, through `clean` then `cellWidth` (`sketch/probes/probe.test.tsx`) → oracle public Bun 1.3.11 `Bun.stringWidth` with the host's extra cells (`compare.js`)
- A2 enumerate: every line of emoji-test.txt 17.0.0 (`gen-emoji-corpus.py`) → oracle the same stand-in, and the line itself for `clean`
- A3 enumerate: every length-3 sequence of the unit kinds in `sweep3.test.tsx` in every row shape at each width, plus every code point after and before a base → oracle `grade3.js` (the stand-in per cluster and a segmenter-free bound)
- A4 enumerate: the same sequences and random strings over 56 kinds, each kind's context varied alone (start, after `\n`, after a space, at the 1024 boundary) → oracle `clean` run twice equals once
- A5 enumerate: every code point before each printable ASCII character, then before non-ASCII partners → oracle the runtime `Intl.Segmenter` grading `mayJoin`; Python `regex` `\X` for the glue
- A6 a part whose unit 1024 falls inside a surrogate pair, a family, a flag, Hangul L+V, a base and a mark → oracle well-formed output within width, and the visible text a prefix of the base's cleaned text plus `…`
- A7 `rowText` and `clean(…, true)` at 1,000 to 2,048,000 units over eight kinds, head against base → oracle best-of-3 wall clock in the runtime, ratio 4n/n
- A8 this repo's and this machine's plan.md titles at 40, 60, 80, 120, 200 columns → oracle the base's rows, per-row diff
- A9 a plan §1 with hidden characters at line starts and ends and Markdown markers through `clean(…, true)` → oracle a per-line diff against the base's `clean`
- A10 the band row with a CJK and a joined-emoji title in the real terminal at a narrow width → oracle what the terminal shows
- A11 re-read of the research report's quotes at their sources → oracle the binary text, the d.ts, the UCD files

Mutants for 3b (each patched into the sketch, `claude plugin test` on the final §4 file; outputs in the planner's scratch `1tr4/mutants/<name>.txt`):

- `mutant: drop the U+FE0F line of clusterWidth → W7 red (m1-no-vs16)`
- `mutant: return cells === 1 && HOST_PLUS_ONE.test(cluster) ? 2 : cells (no 1-cell floor) → W7 red (m2-no-min-1)`
- `mutant: (HOST_PLUS_ONE.test(cluster) ? 2 : 1) → 1 → W7 red (m3-no-host-plus-one)`
- `mutant: the glue's exact check replaced by false → W5 red (m4-no-glue)`
- `mutant: dropped = false after a changed cluster → W5 red (m5-glue-only-after-drop)`
- `mutant: PART_UNITS = Infinity → W9, W10, W12 red (m6-no-cap)`
- `mutant: no wrap prop on the row Text → W8 red (m7-no-backstop)`
- `mutant: const emoji = '' in keepVisible → W4 red (m8-no-emoji-keep)`
- `mutant: cells += cp > 0x7e ? 2 : 1 → W1, W2, W7 and four older rowText tests red (m9-non-ascii-2)`
- `mutant: cut by text.slice(0, room - 1) → W1, W2, W11 red (m10-slice-cut)`
- `mutant: mayJoin without the PREPENDED test → W5 red (m11-ascii-skip-all)`
- `mutant: U+200C and U+200D back in HIDDEN → W15 red (m12-drop-joiners)`
- `mutant: end = PART_UNITS in part → W12 red (m13-cut-not-on-cluster)`
- `mutant: no lone-surrogate repair in part → W13 red (m14-no-surrogate-repair)`
- `mutant: no SHOWN_FORMAT → W7 red (m15-no-shown-format)`
- `mutant: a regional indicator 2 only at a cluster's start → W7 red (m16-regional-at-start-only)`

## 8. Out of scope

- The more-row's cut (`register.tsx`, `more.length <= bodyColumns`): its text is ASCII words and numbers.
- A cap on the pane's text (D2); `maxLines` for phones (D3).
- Matching the host's terminal probe for joined emoji (S1); the combining marks Bun counts (Q3).
- The store tests' timing under load (S5): proposed bean.
- Interacting streams: skills-oz54 touches `register.tsx` (session calls), not the row `<Text>`; skills-lhwh merged first (0.3.3). Out-of-diff review findings: ticket, unless they make a row draw false text.

## 9. Amendments (append-only after `run`)

| id | date | whose ruling (`<the human>` · `default`) | section | was → now | why (reads without the conversation: no id this brief does not define) |
|---|---|---|---|---|---|
| W3-R1-1 | 2026-11-23 | the owner (W3-R1, A) | §2 2a | U+180B–180D and U+180F, kept after their letter, count 0 cells → they count 1 cell (`MONGOLIAN_SELECTOR` beside `SHOWN_FORMAT`); new red test W17 | the review's adversarial lane: a Mongolian title of 20 letter + selector pairs at 60 columns drew 71 cells by the Bun 1.3.11 stand-in (the base: 60); Bun counts each selector 1 |
| W3-R1-2 | 2026-11-23 | the owner (W3-R1, A) | §2 2c | the lone-surrogate repair runs over the whole part, then the PART_UNITS cut → it runs over the first PART_UNITS + 2 units only; the cut and its output are unchanged; new red test W16, one case per field (ticket, title, step, problem) | the review's code lane: lone halves cost 2.20 ms at 16,000 units and 1,269 ms at 16,000,000, so the row's work was not bounded |
| W3-R1-3 | 2026-11-23 | the owner (W3-R1, A) | §4 W14 | best of 3, 64,000 / 16,000 ratio under 8 → best of 5, under 12 | under parallel load the unchanged code read up to ×10.6 and W14 went red in two unrelated runs; a quadratic pass reads ×16 |
| W3-R1-4 | 2026-11-23 | the owner (W3-R1, A) | §2 2h | README "counts more cells, not fewer" → "mostly", naming the two kinds counted short (a joined accent, ruling Q3; a few rare sequences); "except inside an emoji" → "except inside a standard emoji (one of the sequences Unicode lists)" | the review's code lane: by Q3 a joined accent counts 0 where Bun 1.3.11 counts 1; a non-standard tag flag loses its tags |
| W3-R1-5 | 2026-11-23 | the owner (W3-R1, A) | §4 W7 comment | "From the contract (§3 2c)" → "From the design (§2 2a)" | §3 has no 2c; the floors are in §2 2a |
| W3-R2-1 | 2026-11-23 | the owner (W3-R2, A) | §4 W14 | best of 5 at 64,000 against 16,000 units, under ×12 (W3-R1-3) → 256,000 against 16,000 units, under ×64, `timeoutMs` 60,000 | the fix review: correct code read ×16.8 with every core busy, against ×16 for quadratic; on the new test, correct code under full load ×23.3 to ×26.3, a mutant adding n²/16 character reads ×114 (red), one adding n²/128 ×43 (green: W14 catches only a dominant quadratic term) |
| W3-R2-2 | 2026-11-23 | the owner (W3-R2, A) | §4 W16 | ratio under ×4 → under ×16 | the fix review: correct code read ×4.05 once with every core busy; the unfixed code reads ×44 to ×77 |
| W3-R2-3 | 2026-11-23 | the owner (W3-R2, A) | §4 W17 | raw Mongolian letters and invisible selectors in the source → `\u` escapes, same values | the fix review: an editor or scanner that strips invisible characters would change the test silently |
| W3-R3 | 2026-11-23 | the owner (W3-R3, A) | header (run) | review rulings named R1, R2 → W3-R1, W3-R2; the run holds before Wave 4 until the fix of skills-ob78 is on main | §5 names its gate rules R1–R3; after the rebase on main the suite ends on an unhandled abort left by tests outside this change (skills-ob78), so §5 R1 cannot read `0 fail` |
| W3-R4 | 2026-11-23 | the owner (W3-R4, A) | §4 W14 | comment "linear reads about ×16 and a quadratic pass ×256" → the measured readings; the test unchanged; its limit accepted | the round 2 fix review: correct code up to ×58 with every core busy against the bound 64; a full quadratic rescan ×97 idle (red), one 8 times lighter ×63 idle (green) |
| W3-D1 | 2026-11-23 | default | §8 | — → ticket skills-e41h: the glue space after a prepended mark joins a following mark into one cluster | the adversarial review lane: 216 of 73.4M `clean` calls; no visible character changes and width is unaffected |
| W3-D2 | 2026-11-23 | default | §8 | — → ticket skills-nf10: four cluster shapes count one cell short of the stand-in, and U+20E3 after a letter counts 0 (Bun 1) | the adversarial review lane (496 of 550,000 hostile rows) and the round 1 fix review (a keycap title at 60 columns draws 71 cells by the stand-in); the host's truncate-end cuts such a row's end |
| W3-D3 | 2026-11-23 | default | §3 register.tsx | — → the comment line beside `wrap="truncate-end"` kept | the code review lane noted it against "no other line"; it has no behaviour |
| W3-D4 | 2026-11-23 | default | §3 2d | — → `rowText(row, NaN)` left as is | the host gives an integer width, so NaN cannot occur |
| W3-D5 | 2026-11-23 | default | §2 2e | — → a Hangul filler dropped inside one source cluster left as is | no visible character is added or lost |
| W4-R1 | 2026-12-03 | the owner (W4-R1, A) | §4 W14 comment; CHANGELOG | "×180 busy" → "×180 busy (red)", "not a light one" → "not reliably a light one", "review round 3" → "fix review, round 2"; changelog "8 cells" → "8 or 9 cells", "about the first 1,000 characters" → "about the first 1,000 letters (fewer for emoji)"; `.claude-plugin/marketplace.json` companion entry → 0.3.7 | the Wave 4 review lane: the lighter rescan read red with every core busy; a title of 100 four-person family emoji shows 93 at 400 columns; Claude Code's marker for a code point above U+FFFF is 9 cells; the marketplace test fails when its entry and the mod's version differ |
| W4-D1 | 2026-12-03 | default | decisions.md | — → the W3-R4 line's "Round 3 fix review" left as written (append-only); this row names it round 2 | the round 4 review lane: the readings come from the report headed round 2 |
| W4-D2 | 2026-12-03 | default | CHANGELOG | — → "(fewer for emoji)" kept, though a rare ideograph above U+FFFF also counts two units | the round 4 review lane: 2,000 × U+20000 shows 512 |
| W3-R1 | 2026-12-03 | the owner (W3-R1, A) | §9 | — → review round 1 ruled; its amendments are rows W3-R1-1 to W3-R1-5 | the ruling's own record, so each ruling id has a row |
| W3-R2 | 2026-12-03 | the owner (W3-R2, A) | §9 | — → review round 2 ruled; its amendments are rows W3-R2-1 to W3-R2-3 | the ruling's own record, so each ruling id has a row |

unruled: W3-D1, W3-D2, W3-D3, W3-D4, W3-D5, W4-D1, W4-D2

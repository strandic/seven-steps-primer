# skills-1tr4 spike probes

Each `*.test.tsx` is copied into `mods/shawarma-companion/tests/` of a throwaway tree, run with
`CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude plugin test <mod>`, and removed. The test prints one line
(`SWEEP3 `, `SINGLES `/`SEQS `, `JOIN `, `COST `, `REAL `) that a grader reads.

- `sweep3.test.tsx` → `bun grade3.js <output>` (or `../gate.py r3 <tree>`): every length-3 sequence of 20 unit kinds in 8 row shapes at 15 widths (968,000 rows) through `rowText`, and `clean` twice; graded against public Bun 1.3.11 `Bun.stringWidth(…, {ambiguousIsNarrow: true})` per grapheme plus the host's m-class spacing marks and +1 list, and a segmenter-free bound. Read the runner's output from a file: through a pipe its last lines can be lost.
- `probe.test.tsx` (needs `emoji-corpus.ts` from `gen-emoji-corpus.py`) → `bun compare.js <output>`: every code point and every emoji-test.txt 17.0.0 line, cleaned and measured, against the same stand-in.
- `join.test.tsx`: every code point before each printable ASCII character; `mayJoin` against `Intl.Segmenter`.
- `cost.test.tsx`: `rowText` and `clean` at 1 000 to 1 024 000 units, best of 3, run on head and base.
- `real.test.tsx` (needs `real-titles.ts` from `gen-real-titles.py`): rows at 5 widths, diffed head against base.
- `../gate.py r2|r3`: the §5 rules R2 and R3.
- `mutants.py <mod> <out dir> [names]`: applies each one-line mutant, runs the suite, restores the file.

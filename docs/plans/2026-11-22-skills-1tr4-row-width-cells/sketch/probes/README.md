# skills-1tr4 spike probes

Each `*.test.tsx` is copied into `mods/shawarma-companion/tests/` of a throwaway tree, run with
`CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude plugin test <mod>`, and removed. The test prints one line
(`SWEEP3 `, `SINGLES `/`SEQS `, `JOIN `, `COST `, `REAL `) that a grader reads.

- `sweep3.test.tsx` → `bun grade3.js <output>`: length-3 sequences of 18 unit kinds through `rowText` and `clean`; graded against public Bun 1.3.11 `Bun.stringWidth(…, {ambiguousIsNarrow: true})` plus the host's +1 list and Devanagari spacing marks.
- `probe.test.tsx` (needs `emoji-corpus.ts` from `gen-emoji-corpus.py`) → `bun compare.js <output>`: every code point and every emoji-test.txt 17.0.0 line, cleaned and measured, against the same stand-in.
- `join.test.tsx`: every code point before each printable ASCII character; `mayJoin` against `Intl.Segmenter`.
- `cost.test.tsx`: `rowText` and `clean` at 1 000 to 1 024 000 units, best of 3, run on head and base.
- `real.test.tsx` (needs `real-titles.ts` from `gen-real-titles.py`): rows at 5 widths, diffed head against base.
- `mutants.py <mod> <out dir> [names]`: applies each one-line mutant, runs the suite, restores the file.

# Review round 3: the fix-review lane on ede96e2 (ruled W3-R3: A)

Pre-round head: `ede96e2` (with `09a927b`, plans only). Report: `reports/fix2/report.md`. The round's diff against `ede96e2` is `reports/w3/round3-diff.patch` (2 files, 63 insertions, 1 deletion). It stays local.

## Readings

- Suite after the round: `390 pass` / `0 fail` / `Ran 390 tests across 1 file.` Validate: `✔ Validation passed`. tsc 6.0.3: exit 0.
- With the round's tests and the round-2 code (`register.tsx` stashed): `387 pass` / `3 fail`: W3-20, W3-21, W3-22, each on its own assertion (the alias write's `new-1` won).
- Round mutants (`scratchpad mut-r3`), each killed: no re-check (W3-20, W3-21, W3-22); the sequence check only (W3-22); the armed check only (W3-21).
- Observation, pre-existing: when two refreshes overlap, the one that ends last publishes its own scan, which can be older. W3-22 first read `[]` after the slow write ended: the direct write's ticket `b-1` was set, but the slow refresh's scan predates its marker. The next refresh shows it. W3-22 asserts after the next call.

## Findings and labels

| finding | label | change | tests |
|---|---|---|---|
| fix2-N1 the alias lookup waits on a stat after the checks; a skill call, a `/resume` or a direct write during the stat is overridden | APPLY | after an alias match, the write takes the ticket only if no skill call or resume came since its call started (`wrote.seq === skillSeq`; a resume bumps it) and the session is still armed | W3-20, W3-21, W3-22 |
| fix2-N2 one stat per unmatched marker path while armed, in turn, up to 2 s each | DEFAULT (a limit on a line the PR adds) | none | probed by the lane (B11) |
| fix2-N3 a resume event whose `session_id` is not a non-empty string is ignored | DECLINE unreachable (the d.ts types it `string`; the engine sends the target live) | none | W3-19 pins the empty string |
| fix2-N4 an event naming a session the process never switches to leaves `leaving` set | DECLINE unreachable (the engine switches to the session it names, live) | none | — |
| fix2-N5 a hot reload inside the leaving window | DEFAULT, already W3-D4 | none | — |
| fix2-N6 store unreadable: `/resume` of the running session wipes the ticket | DECLINE pre-existing (the same on control) | none | — |
| fix2-N7 the id changes and a refresh runs before the event | DECLINE unreachable (live order: the event first) and improved | none | — |
| fix2-N8 `$.session.id` failing at the event | DECLINE pre-existing | none | — |
| fix2-N9 a direct match beats an earlier alias match in one call | DECLINE pre-existing (observation) | none | — |
| fix2-N10 a tree whose `.shawarma` is itself a link | DECLINE pre-existing | none | — |
| overlapping refreshes publish an older scan (found in this round) | DECLINE pre-existing | none | the next refresh shows it |

## Fix-review lane 3 on 93501f7 (`reports/fix3/report.md`)

N1 closed: B10, B10b, B14, C3, C4, C7 right on the fix, wrong on the control; W3-20 to W3-22 fail on the control (`387 pass / 3 fail`); each re-check condition pinned by a test. Suite `390 pass / 0 fail`, validate passed, tsc exit 0 (lane's readings).

| finding | label | change |
|---|---|---|
| fix3-R1 a skill call sets the ticket before it bumps `skillSeq`; an alias stat answering during that state write still overrides it | DEFAULT (a limit reproduced on lines the PR adds; the gap is one `$.state` write; a fix is a fourth round) | none |
| fix3-C5b the 15 s check disarms on the own ticket during the stat; the alias write is dropped | DECLINE false-positive (the intended rule: a listed own ticket stops the watch) | none |
| fix3-C2 a hot reload during the stat after a skill call drops the alias write | DECLINE false-positive (direct writes behave the same on both commits, C2d) | none |
| fix3-C11 overlapping refreshes publish an older scan | DEFAULT, already W3-D6 | none |
| fix3-N2 cost | DEFAULT, already W3-D5 | none |

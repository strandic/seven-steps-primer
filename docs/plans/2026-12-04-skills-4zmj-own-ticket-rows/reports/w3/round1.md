# Review round 1: grading and fixes (uncommitted, awaiting the round's ruling)

Pre-round head: `b063404`. Reports: `reports/3a/report.md`, `reports/3b/report.md`. The round's diff against `b063404` is `reports/w3/round1-diff.patch` (5 files, 263 insertions, 46 deletions; `git diff --stat`). It stays local.

## Readings

- Suite after the round: `claude plugin test mods/shawarma-companion` gave `378 pass` / `0 fail` / `Ran 378 tests across 1 file.`
- Validate: `✔ Validation passed`. tsc 6.0.3: exit 0.
- Before the fixes, with the round's tests in, the suite read `368 pass` / `10 fail`, twice. The 10 failures are T54, W3-1, W3-3, W3-4 ×3, W3-5, W3-6, W3-7 (outside the trees) and W3-8. Each one failed on its own assertion, for the finding's reason.
- The brief's 18 mutants, re-run on the round's code with 4 patterns updated where the lines moved: all 18 killed (M2 now also by W3-10, M13 by W3-9, M15 by W3-7).
- Round mutants (`scratchpad mut-r1`), each killed:
  - R1, the resume not forgotten: W3-1.
  - R2, `/clear` forgets: W3-2.
  - R3, a stale write is kept: W3-3.
  - R4, the Skill call counts before its result: W3-4 ×2.
  - R6, `deny` is not treated as a refusal: W3-4.
  - R7, the old pane reason: W3-5.
  - R8, the cap counts bytes: T54, W3-6.
  - R9, writes matched by name: W3-7.
  - R10, no real-path entry: W3-7 (link).
  - R11, the state read is unbounded: W3-8.
  - R12, `skillSeq` is not bumped: W3-3.
  - The leaving-id guard removed: W3-1.
  - The resume hook removed: W3-1.
- R5 was withdrawn. A command result has no `deny` (`CommandRunResult` in the 2.1.336 d.ts), so the check it removed was dropped too.
- Live checks, headless and interactive, with an instrumented copy of the round's code:
  - Interactive: `/sk2:shawarma plan skills-probe3`, then `/resume` of a session that stored `skills-probe9`. The mod then held `{skills-probe9, armed}` under the resumed id. The same check on an earlier form of the fix (forget and refresh inside the hook) held `skills-probe3`.
  - An event probe showed why: classic `SessionStart` `source: 'resume'` is raised while `$.session.id()` still answers the old id. The order was `session.load {id}`, `session.end {reason: resume}`, then classic `SessionStart {source: resume}`.
  - Headless relative Write of `.shawarma/active-new-9`: `{new-9, disarmed}`.
- Observation: W8 and V16, two old tests, each failed once in a run made while other suites ran at the same time. Both passed in every later run (6 runs).

## Findings and labels

| finding | label | change | tests |
|---|---|---|---|
| 3a-F1 in-process `/resume` keeps the old ticket and overwrites the resumed entry | APPLY | a `classic.SessionStart` hook on `source: 'resume'` forgets the ticket; nothing is restored or stored under the id being left until the id changes | W3-1, W3-2 (guard: `/clear` keeps it) |
| 3a-F2 a write whose update ends after a later skill call takes its marker | APPLY | `skillSeq`: a write records it when its call starts; `settle` drops the paths of a write older than the last skill call | W3-3 |
| 3a-F3 a refused or failed skill call still switches | APPLY | the Skill tool hook sets the ticket after `next(e)` and only when the result is not `isError` or `deny`; the typed hook calls `next(e)` first, so a command that throws sets nothing | W3-4 ×3 |
| 3a-F4 the pane says "past the 20-row limit" for another ticket's run | APPLY | `Scan.shown`; a new reason `not shown (not this session's ticket)`; README line | W3-5 |
| 3a-F5 a typed command waits for a refresh before it runs | APPLY | the same reorder as 3a-F3 | W3-4 (typed) |
| 3a-F6 the cap counted UTF-8 bytes; APFS counts 255 UTF-16 units | APPLY, RULING (changes D9) | `fitsName`: `'active-'.length + ticket.length <= 255` | T54 changed, W3-6 |
| 3b-F1 a write is matched to a listed marker by name, not by path | APPLY | `settle` takes a written path only when it is a listed marker's path, by the tree's path or its real path | W3-7 ×2 |
| 3b-F2 the `$.state` read and write of the ticket are unbounded | APPLY | `bounded` on both | W3-8 |
| 3b-F3 a Skill call now waits up to 2 s per stalled store or session call | DEFAULT (a limit on a line the PR adds) | none | probed by 3b |
| 3b-F4 settle's "Never throws" is unproven for a clock rejection | APPLY (prose) | doc comment | none |
| 3b-F5 README: 0.3 entries read as deleted outright | APPLY (prose) | README | T35 |
| 3b O11, O20, O45, O46 survivors | APPLY (tests only) | none | W3-9, W3-10, W3-11, W3-12 |
| 3b O6, O7 survivors | APPLY (tests only) | none | T7 `xshawarma`, `a:xshawarma`; T15 `x.shawarma/active-wt-1` |
| 3b O3 survivor | DECLINE superseded | the byte count is gone (3a-F6) | — |
| 3b O28, O37, O38 survivors | DEFAULT (unpinned lines) | none: the 15 s check's settle, `isError` on Bash, a relative path with no cwd | — |
| 3b claims: CHANGELOG omits "that the mod lists" | APPLY (prose) | CHANGELOG | — |

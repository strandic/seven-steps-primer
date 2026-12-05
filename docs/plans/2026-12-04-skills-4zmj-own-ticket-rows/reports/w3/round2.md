# Review round 2: the fix-review lane on 5f6bb91 (ruled W3-R2: A)

Pre-round head: `5f6bb91` (with `044a6da`, plans only). Report: `reports/fix1/report.md`. The round's diff against `5f6bb91` is `reports/w3/round2-diff.patch` (3 files, 117 insertions, 11 deletions). It stays local.

## Readings

- Suite after the round: `387 pass` / `0 fail` / `Ran 387 tests across 1 file.` Validate: `✔ Validation passed`. tsc 6.0.3: exit 0.
- Before the fix, with the round's tests in, the suite read `379 pass` / `6 fail`: W3-13 ×2, W3-14, W3-15, W3-17 and W3-18. Each failed on its own assertion. W3-16 (`--continue`) passed before and after, so it is a guard. W3-14b and W3-19 were added later as guards for the mutants Q1 and Q5.
- Round mutants (`scratchpad mut-r2`), each killed:
  - Q1, a resume of the running session forgets: W3-14 (store refused).
  - Q2, `leaving` is always the current id: W3-13, W3-15.
  - Q3, no alias real path: W3-17.
  - Q4, `'deny' in result`: W3-18.
  - Q5, the target is ignored: W3-19.
- Live event probe, interactive, 2.1.337: on an in-process `/resume`, classic SessionStart has `source: 'resume'` and `session_id` = the resumed session's id, while `$.session.id()` still answers the old id. The lane read startup `--resume` (the event and `$.session.id()` both answer the resumed id) and `--continue` (the event names the resumed id; `$.session.id()` answers a fresh one).
- Live end-to-end runs, with an instrumented copy of the round's code:
  - A session stored `skills-probe10`.
  - Startup `claude -p --resume` of it gave `{skills-probe10, armed}`. Its own Write of `.shawarma/active-new-11` then gave `{new-11, disarmed}`; the `skills-probe10` marker does not exist, so the watch was on (D8).
  - An interactive session on `skills-probe3`, then `/resume` of that session, held `{new-11, disarmed}`: the resumed session's own latest ticket.

## Findings and labels

| finding | label | change | tests |
|---|---|---|---|
| fix1-F1 a startup `--resume` (and `/resume` of the running session) lost the ticket for the whole process | APPLY | the resume hook reads the event's `session_id` (the target). It forgets only when the target is not the session this process read in. It marks the current id as being left only when it differs from the target. | W3-13 ×2, W3-14 ×2, W3-15, W3-16, W3-19 |
| fix1-F2 a Write through a link alias of a tree was not taken (regression from round 1) | APPLY | while armed, a written marker path that matches no listed path is looked up by its directory's real path (one `fs.stat` each, only then) | W3-17 |
| fix1-F3 `{ deny: undefined }` counted as a refusal | APPLY | `deny !== undefined` | W3-18 |
| fix1-F4 the typed command's answer still waits for the refresh (the command itself runs at once) | DEFAULT (a limit on a line the PR adds; the Skill path waits the same) | none | probed by the lane |
| fix1-F5 a hot reload between a `/resume` and the id change loses `leaving` and brings back 3a-F1 | DEFAULT (residue: a narrow window; `leaving` is a module variable) | none | probed by the lane (A8) |
| fix1-F6 a write that starts while the Skill call is still pending is not taken | APPLY (prose) | README: "started before the skill call returned" | probed by the lane (A20) |

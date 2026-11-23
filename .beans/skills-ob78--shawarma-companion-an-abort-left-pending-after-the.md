---
# skills-ob78
title: 'shawarma-companion: an abort left pending after the oz54 V-tests fails any long test file run'
status: completed
type: bug
priority: normal
tags:
    - shawarma
created_at: 2026-11-23T08:56:42Z
updated_at: 2026-11-23T16:41:27Z
blocking:
    - skills-1tr4
---

Since PR 17 (skills-oz54, companion 0.3.4), `tests/band.test.tsx` leaves an abort pending after the skills-oz54 V-tests, which hold session calls open with `never()`. About 6 s later something aborts them and nothing handles the rejection. Any test that keeps the file running that long after them ends the run on:

```
(fail) the file ran to its end [0.00ms]
  a rejection nothing handled: The operation was aborted.
```

Reproduction (found running skills-1tr4, 2026-11-23): append to `mods/shawarma-companion/tests/band.test.tsx` on origin/main (324197d)

```
describe('probe: a long idle test at the end', () => {
  test('wait 6 s', { timeoutMs: 60_000 }, async () => {
    await new Promise(resolve => setTimeout(resolve, 6_000))
    expect(true).toBe(true)
  })
})
```

then `CLAUDE_CONFIG_DIR=$HOME/.claude-personal claude-personal plugin test mods/shawarma-companion > out.txt 2>&1`: `327 pass / 1 fail`, the failure above. A busy-wait of 6 s gives the same. The same probe on 1f961fb (before PR 17) reads `304 pass / 0 fail`; on PR 17's merge (9cc8494) it fails.

Not checked: whether the mod's own code (not only the tests) leaves the rejection unhandled when a session call never answers.

Blocks skills-1tr4 (its W14 runs long enough after the V-tests to trip it). Worst case: a red suite; no wrong output seen.

## Plan paused: 1 question (2026-11-23)

Plan dir: docs/plans/2026-11-23-skills-ob78-dropped-test-calls/ (branch skills-ob78-abort-handled, .worktrees/skills-ob78). Triage: not trivial (the ticket names the symptom, not the change), not settled → design interview.

Readings (`claude plugin test` on scratch copies of the mod, each with the ticket's 6 s probe appended):
- Two sources, not one. oz54 V17 alone (`void bash($, 'true')`) on 9cc8494: `2 pass / 1 fail`, "The operation was aborted.". 5w5c V5 alone (`void $.tool.call({… 'hang' …})`) on 324197d: `2 pass / 1 fail`, "no implementation for tool.call". The oz54 block alone on 324197d: `19 pass / 0 fail`.
- Mechanism: the test drops the call's promise with `void`; the kit lets a call held past a hook's budget go ("one held past a hook's budget (ten seconds of real time) is let go, as a hook that overran", `Mock.clock`, claude-code.d.ts@2.1.330); the call then rejects and nothing handles it. With `.catch` on either site: `CAUGHT AbortError: The operation was aborted.` / `CAUGHT HooksError: no implementation for tool.call`, `2 pass / 0 fail`.
- At runtime, outside tests: no. The engine is the caller of the mod's hooks and handles a hook that fails or overruns. The mod's own two dropped promises end in a handler (`register.tsx:682` `.catch(() => undefined)`; `:863` `openOn` cannot reject, `:745-747`); `within()` attaches its handler when the call starts (`:187`, `:335`); `$.ui.log` returns `void`.
- 16 statement-level `void` lines in `band.test.tsx`; 4 handle a rejection.

Q1 RULING asked: A (reco) `drop()` at every site plus a check that no test line starts with `void ` · B, a permanent 10 s idle tail test · C, release every held call at its test's end.

## Rulings

- Q1 (2026-11-23): "Go with reco" → A. Error directions: too little handled (a red suite, the bug: an inconvenience) and too much (a rejection during a test no longer reported by the kit's end-of-file check: a missed defect, the corrupting direction). The frozen rule keeps every test's own assertions; the four tests that assert nothing on the dropped call are listed in the brief.

## Plan (2026-11-23): brief frozen

Brief: docs/plans/2026-11-23-skills-ob78-dropped-test-calls/plan.md on branch skills-ob78-abort-handled (sketch/sketch.patch beside it). Option A per Q1: `drop()` at the 16 sites, guard O1, and `scripts/test/mod-tests.test.mjs` (a kit test cannot read source: executed). Readings (`claude plugin test` on `.worktrees/ob78-spike`): final sketch `327 pass` / `0 fail` ×2; with a 12 s idle tail `328 pass` / `0 fail`, base with the tail `327 pass` / `1 fail` ("The operation was aborted."); mutant `drop` without its catch `327 pass` / `1 fail` (file-end line). Scan: sketch `ℹ tests 2 ℹ pass 2 ℹ fail 0`; base test file `ℹ fail 1`, 16 lines. `claude plugin validate`: `✔ Validation passed`. Attack lane: reports/attack/report.md (A1–A6).

Runtime: the leak is the test's own dropped promise; under the kit, none of the mod's 17 `$` calls leaves a rejection unhandled when it rejects or never answers (A4: `68 pass` / `0 fail`). One unexecuted exception: a synchronous `$.ui.open` throw at `register.tsx:863` (D2).

freeze_check.py plan.md --repo .worktrees/ob78-spike --listing <`grep -n '^- Lesson (' docs/plans/lessons.md`, empty> → `PASS`.

unruled: D1 the scan sees only `void` at a line's start (A1) — default keep, stated in its header
unruled: D2 `void openOn` at `register.tsx:863` and a synchronous `$.ui.open` throw (S5) — default a new ticket, not folded
unruled: D3 `fs.exists` at `register.tsx:551`, `:729` has no 2 s bound (S6) — default a new ticket, not folded

## Run (2026-11-23): PR 19 open

PR: https://github.com/strandic/skills/pull/19 (squash), branch `skills-ob78-abort-handled`, head `ac8e937`. The PR's Verification, Decisions and Findings tables hold the readings and every row.

Gate on head `ac8e937`: R1 `327 pass` / `0 fail` / `Ran 327 tests across 1 file.`; R2 `ℹ tests 2 ℹ pass 2 ℹ fail 0`; R3 (12 s tail) `328 pass` / `0 fail`, no file-end line; `check_pr.py … --base origin/main` → PASS.

Rulings: W3-R1 A (owner: "Go with reco"): review round 1 applied F1 (about 5 s, not 10), F2 (only the file that dropped the call fails), F3 (`fileURLToPath`, with a regression test).

Defaults standing (strike any to rule it): D1 the scan sees only `void` at a line's start; D2 → skills-15ej; D3 → skills-8y3n; W3-D1 the 5 s counts from the test's end; W3-D2 the scan's missing self-test → skills-rccj. Also ticketed: skills-szrn (other tests use `URL.pathname`).

## Closed (2026-11-23)

PR 19 merged into origin/main at `7ceeb89`.

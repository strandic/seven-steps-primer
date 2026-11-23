---
# skills-ob78
title: 'shawarma-companion: an abort left pending after the oz54 V-tests fails any long test file run'
status: todo
type: bug
tags:
    - shawarma
created_at: 2026-11-23T08:56:42Z
updated_at: 2026-11-23T08:56:42Z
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

---
# skills-wn2q
title: 'graders test: body-buffer-shared detect script sometimes does not fire on the seeded service under the full parallel run'
status: todo
type: bug
priority: low
created_at: 2026-12-01T20:19:39Z
updated_at: 2026-12-01T20:19:39Z
---

Seen during the skills-gdwc gate (2026-12-01). That branch changes nothing under `scripts/` or `evals/`.

One full run of `node --test scripts/test/*.test.mjs` read `ℹ tests 681 ℹ pass 677 ℹ fail 2 ℹ skipped 2`; besides the known marketplace failure (skills-zugg):

    ✖ every detect script fires on the seeded service, is silent on the clean one, and survives the feature (937.816625ms)
      AssertionError [ERR_ASSERTION]: body-buffer-shared: does not fire on the seeded service — the defect is not there
      0 !== 1
      at … scripts/test/graders.test.mjs:1594:14

The next full run read `pass 678 · fail 1` (marketplace only), and the test alone (`node --test --test-name-pattern="every detect script fires" scripts/test/graders.test.mjs`) passed 3 of 3. It fails only sometimes under the full parallel run: likely a timing or shared-resource dependence in the `body-buffer-shared` detect script or its seeded service.

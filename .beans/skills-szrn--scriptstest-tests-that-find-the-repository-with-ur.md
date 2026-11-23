---
# skills-szrn
title: 'scripts/test: tests that find the repository with URL.pathname fail from a path holding a space'
status: todo
type: bug
tags:
    - tooling
created_at: 2026-11-23T16:30:12Z
updated_at: 2026-11-23T16:30:12Z
---

Found by the skills-ob78 fix review (observation O2). Pre-existing on origin/main 324197d.

From a checkout whose path holds a space, `node --test scripts/test/*.test.mjs` read `tests 679 pass 671 fail 6` (the marketplace pair, `frontmatter.test.mjs` failing to load, two plantime pipe tests, and "the CLI prints from any path to the script: a link, a %, a #"). The `URL.pathname` uses: `marketplace.test.mjs:13`, `frontmatter.test.mjs:18`, `plantime.test.mjs:545`, `:603`, `:786`. `runmeter.test.mjs:31` already uses `fileURLToPath` for this reason; skills-ob78 did the same for `mod-tests.test.mjs`.

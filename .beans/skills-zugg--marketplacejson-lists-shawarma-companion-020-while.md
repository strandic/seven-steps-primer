---
# skills-zugg
title: marketplace.json lists shawarma-companion 0.2.0 while the mod is 0.3.6; marketplace test red on main
status: todo
type: bug
priority: normal
tags:
    - shawarma-companion
created_at: 2026-12-01T19:30:25Z
updated_at: 2026-12-01T19:30:25Z
---

Found during the skills-gdwc run (Wave 2), on origin/main 7ceeb89.

`node --test scripts/test/*.test.mjs` on origin/main reads `ℹ tests 681 ℹ pass 678 ℹ fail 1 ℹ skipped 2`. The failure:

    ✖ every marketplace entry names a plugin.json with the same name and version
    test at scripts/test/marketplace.test.mjs:16:1

`.claude-plugin/marketplace.json` lists `shawarma-companion` at `0.2.0`; `mods/shawarma-companion/.claude-plugin/plugin.json` is `0.3.6` (bumped by skills-oz54, skills-5w5c, skills-ob78 without the marketplace entry). The changelog says marketplace users only get changes when the version goes up, so they may not be offered companion 0.3.x.

## Fix

Set the companion entry's version in `marketplace.json` to the mod's version, in the same commit as each companion bump. The skill text or the companion's release steps could name the marketplace file (retro).

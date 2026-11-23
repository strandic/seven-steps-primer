---
# skills-e41h
title: 'shawarma-companion: clean''s glue space joins a prepended mark to a following mark'
status: todo
type: bug
tags:
    - shawarma
created_at: 2026-11-23T16:49:12Z
updated_at: 2026-11-23T16:49:12Z
---

Found by the skills-1tr4 review (adversarial lane 3a, finding F1; default W3-D1: a new ticket, not folded).

`clean` (`mods/shawarma-companion/hooks/model.ts:216`) puts a space where a dropped character would join two clusters. It checks only that the left cluster does not join the next character, never that `left + ' ' + next` stays apart. After a prepended mark (U+0600-0605, U+06DD, U+0D4E, U+111C2 and the rest of `PREPENDED`, 27 code points), a dropped character, then an Extend, SpacingMark, ZWJ/ZWNJ, emoji modifier or U+20E3, the space joins both sides (UAX #29 GB9b, then GB9/GB9a): one cluster where the source drew three.

Executed (plugin runtime): `clean("؀​́")` gives U+0600 U+0020 U+0301, one cluster; the source is three. The same for U+0D4E U+200B U+093E, U+0600 U+200B U+1F3FD, U+111C2 U+2060 U+094D. A sweep of 73.4M `clean` calls found 216 such cases, all this pattern.

Impact: no visible character changes; width is unaffected (`cellWidth` counts 1 + 1 + 1). Without the glue the result would be one cluster too, so it is no worse than before skills-1tr4.

Likely fix: when `last` ends in a prepended mark and `piece` starts with a mark, use a glue that does not join (for example drop the glue and accept the join, or put the mark on its own cluster with a visible base).

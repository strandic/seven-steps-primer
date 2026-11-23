---
# skills-nf10
title: 'shawarma-companion: some row clusters are counted fewer cells than the host draws (keycap after a letter, four rarer shapes)'
status: todo
type: bug
tags:
    - shawarma
created_at: 2026-11-23T16:49:19Z
updated_at: 2026-11-23T16:49:19Z
---

Found by the skills-1tr4 review (adversarial lane 3a, finding F3, and the round 1 fix review, finding F4; default W3-D2: a new ticket, not folded).

`clusterWidth` (`mods/shawarma-companion/hooks/model.ts:321-332`) counts some clusters fewer cells than the host stand-in (public Bun 1.3.11 `Bun.stringWidth` plus the host's extra cells). The host's `wrap="truncate-end"` then cuts the row's end instead of wrapping it.

One cell short (lane 3a, 496 of 550,000 hostile rows):
- prepend + keycap, e.g. U+0D4E U+0031 U+FE0F U+20E3: `cellWidth` 2, Bun 3 (the U+FE0F floor ignores a prepend before the keycap);
- host-plus-one + spacing mark, e.g. U+17A4 U+093E or U+261D U+093E: 2 against 3 (the host-plus-one rule applies only when the sum is 1);
- dangling U+2764 U+200D: 1 against 2;
- a lone spacing mark + U+FE0E: 1 against 2.

Many cells short (fix review round 1, F4): U+20E3 (an enclosing mark) after a non-keycap letter counts 0, Bun counts 1, under ruling Q3 of skills-1tr4 (combining marks count 0). `rowText` with title `skills-x — ` + 40 × `a` U+20E3 at 60 columns: `cellWidth` 60, Bun 71. A fuzz's worst row ran 26 cells over.

Decide first whether Q3 should cover enclosing marks (Me) as well as accents (Mn); then fix the four one-short shapes.

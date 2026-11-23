---
# skills-15ej
title: 'shawarma-companion: the row button''s openOn call is not handled if $.ui.open throws before returning'
status: todo
type: bug
tags:
    - shawarma
created_at: 2026-11-23T15:45:27Z
updated_at: 2026-11-23T15:45:27Z
---

Found by the skills-ob78 plan (attack line A4, finding S5; default D2: a new ticket, not folded into that tests-only change).

`mods/shawarma-companion/hooks/register.tsx:863` starts `void openOn($, row.marker)` and does not handle its result. `openOn` (`:745-747`) catches its `update` and turns a rejection of `$.ui.open` into a value, so every failure the test kit can make is handled. If `$.ui.open` threw synchronously, before returning a promise, `openOn` would reject and nothing would handle it, at runtime too.

Unexecuted: the test kit cannot make `$.ui.open` throw synchronously. Same line on origin/main 324197d.

Likely fix: `.catch(() => undefined)` at `:863`, or a try around the `$.ui.open` call inside `openOn`.

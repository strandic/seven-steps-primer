---
# skills-8y3n
title: 'shawarma-companion: fs.exists calls have no 2-second bound'
status: todo
type: bug
tags:
    - shawarma
created_at: 2026-11-23T15:45:27Z
updated_at: 2026-11-23T15:45:27Z
---

Found by the skills-ob78 plan (attack line A4 side reading, finding S6; default D3: a new ticket, not folded into that tests-only change).

`mods/shawarma-companion/hooks/register.tsx:551` and `:729` call `$.fs.exists` without racing it against the 2-second bound (`within`) the mod uses for its other engine calls since skills-oz54. In a kit probe where `fs.exists` never answers, the hook waited until the kit let it go (about ten seconds), instead of giving up after 2 s.

Pre-existing: same lines on origin/main 324197d.

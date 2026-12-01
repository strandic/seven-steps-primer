---
# skills-o7im
title: 'check_pr P11: a default row changing a bare hex value a rule quotes (a checksum) passes when it does not name the rule'
status: todo
type: bug
priority: low
tags:
    - shawarma
created_at: 2026-12-01T19:28:44Z
updated_at: 2026-12-01T19:28:44Z
---

Found while planning skills-gdwc (the P11 default-row check now lets a row quote a rule's commit id, ruling G1). Default D3 of that plan.

## What happens

After the skills-gdwc fix, P11's default-row check skips a backticked span shared with a §5 rule when the span is only a commit id (7 to 40 lowercase hex characters, with a digit and a letter a-f), unless the row names the rule. A checksum or file sha1 a rule quotes on its own has the same shape. A default row that changes it, without naming the rule, passes P11.

Executed at plan time (skills-gdwc attack lane): a rule `` Dataset: the transcripts file, sha1 `2ed1fb3d50923e298e3246ff1810e2b680e163f5` `` and a default row `` transcripts sha1 `2ed1…` → `a970…` `` read P11 on origin/main 7ceeb89 and no P11 with the fix. No committed brief's §5 rule quotes a bare hex span today.

## Options to weigh

- Count a commit-id span only when it resolves to a commit in `--repo` (only with `--repo`).
- Ask briefs to write a checksum with a label inside the backticks (`sha1=…`), so it is not a bare hex span (skill text: retro only).
- Leave it: the row names the rule in most real changes.

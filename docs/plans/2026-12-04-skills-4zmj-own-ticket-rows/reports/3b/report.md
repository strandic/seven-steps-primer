# Lane 3b (code review): skills-4zmj at b063404

Scope: read-only on the repo. All work was done in `/private/tmp/claude-502/s/369727806025/scratchpad/lane-3b/`:
- `mod/` is the mutant copy (restored byte-for-byte after each run).
- `mod2/` holds the probes.
- `mod3/` runs the probes against the base modules (b2ac905).
- Outputs are in `out/<name>.txt`, `listed.txt`, `own.txt` and `probes*.txt`.

I did not write anything in the worktree. Its one untracked folder, `reports/3a/`, belongs to lane 3a.

Readings:
- Control (unpatched b063404): `361 pass` / `0 fail` / `Ran 361 tests across 1 file.`
- tsc 6.0.3 on the hooks with the 2.1.336 d.ts: exit 0, no output.

## 1. Mutant table

Runner: `run.py` (the planner's MUT table, pointed at `mod/`). It asserts that each pattern occurs exactly once. Every patch applied. The control reading was 361/0 for every row.

| name | patch | red tests | reading |
|---|---|---|---|
| M1 | `isMain && await onSkill(` → `await onSkill(` | T4 | 360/1 |
| M2 | listed ticket does not stop the watch | T17, T51 | 359/2 |
| M3 | `isFailed ? [] :` → `false ? [] :` | T57 | 360/1 |
| M4 | hidden shows every marker | 60 red (T1…T57, T44, C4) | 301/60; the brief says 59, T57 is the extra |
| M5 | `skill.includes('shawarma')` | T7 ×3 | 358/3 |
| M6 | blank session stored | T28, Q6-9, U1 ×2, U2, U4, U7 | 354/7 |
| M7 | store overrides a skill call | T52 | 360/1 |
| M8 | prune `claims:` only | T35 | 360/1 |
| M9 | old wording | T20, T21, T26, C4 | 357/4 |
| M10 | unset `others` reads full | T45 | 360/1 |
| M11 | never disarmed | T51 | 360/1 |
| M12 | `(plan\|run)` anywhere | T6 ×4 | 357/4 |
| M13 | unconditional write | T47 | 360/1 |
| M14 | no cap on the argument | T48 | 360/1 |
| M15 | `wrote[0]` taken | T49, T50 | 359/2 |
| M16 | no cap on a stored ticket | T35 | 360/1 |
| M17 | leading whitespace allowed | T6 ×2 | 359/2 |
| M18 | a resumed ticket disarmed | T55 | 360/1 |

All 18 listed mutants are killed. None reads like the control. The planner's old `mut/final2.txt` shows M3 at 0 fail; that reading predates T57 and is stale.

**My own mutants, on changed lines** (runner: `run2.py`).

Killed:
- O1 `bytes >=` → T54
- O2 emoji counted as 3 bytes → T54
- O5 `ticket: null` entries refused → T35
- O9 blank means any null ticket → T48
- O10 write when the id was not restored → T33
- O22 `isOwnSet` never set → T52
- O24 `active-` prefix not counted → T54
- O32 `$.state` read every time → T32
- O33 `othersOf` drops `full` → 155 red
- O35 `ifVersion: 0` → T48
- O36 skip the write when the value changed → T48
- O40 no refresh after a typed command → T1, T3, T5
- O41 no refresh after a Skill call → 26 red
- O47 scan in git order, own tree not first → Q6
- O48 signature without the count → T26
- O49 `plugin.json` default `"full"` → T24

**Survivors** (each read 361 pass / 0 fail):

| name | patch (file) | what is left unpinned |
|---|---|---|
| O3 | `cp < 0x10000 ? 2` (model.ts `fitsName`) | 3-byte characters (CJK) counted as 2 bytes. No test has a 3-byte ticket. |
| O4 | parseOwn drops `Number.isFinite(at)` | Equivalent: a JSON store cannot hold NaN or Infinity. |
| O6 | `endsWith(':shawarma')` → `endsWith('shawarma')` | A skill named `xshawarma` would count. T7's names do not catch it. Probe P9 shows the real code ignores it. |
| O7 | markerTicket `endsWith('.shawarma')` | `foo.shawarma/active-x` would count as a marker. |
| O8 | empty session id accepted | Near-equivalent: the engine does not answer `''`. |
| O11 | `stored = { id, value }` even when `isSet` is false | A refused conditional write is never retried. The retry promised in §2f is unpinned. |
| O12 | restore ignores `held.ticket` | Differs only after a hot reload. The kit cannot run a reload. |
| O20 | in settle, a written marker beats a listed ticket | A resumed session whose stored ticket is listed and whose first update writes another listed marker. D7's priority between the two is unpinned. |
| O23 | prune may touch the session's own key | Near-equivalent: its own entry is young. |
| O25 | `\s+` → ` +` | A tab between `plan` and the ticket. Probe P13: the real code accepts a tab. D2 allows it. |
| O28 | the 15 s check reads `own` and skips `settle` | No test needs the check to restore, disarm or store. |
| O37 | `isError` ignored for Bash | Untested. Live Bash results carry no changed files anyway (Q4). |
| O38 | relative path resolved against `/` when the cwd read failed | Untested. |
| O39 | Skill call always refreshes | Behaviour-equivalent; cost only. |
| O42 | own-ticket markers not ordered | README "newest first" within the session's own group is unpinned. T19 passes because the scan order is already own tree first. |
| O45 | stays armed after taking a written marker | README:46 "or the session has taken a marker it wrote, later writes of other markers do not change the ticket" is unpinned. T51 and M11 cover only the listed-ticket path. |
| O46 | last written marker taken, not the first | "first marker" with two markers in one call is unpinned. |

The survivors worth a test are O45, O20, O11 and O28. The rest are equivalent or low-impact.

## 2. Invariants and the brief

The code matches §2 and §3 line by line:
- the `Own` shape and `NO_OWN`;
- the store entry `{ ticket, at }` under `ticket:<id>`;
- `fitsName` (UTF-8 bytes of `active-<ticket>`, at most 255) and `parseOwn`;
- `isOwnSet` (set in `setOwn`);
- D7 settle (register.tsx:186-190);
- D8 restore (register.tsx:232);
- D9 regex (model.ts `/^(?:plan|run)\s+(\S+)/`);
- 2f write conditions (:194-195): versioned get and conditional set raced together;
- 2g prune of both prefixes;
- 2h pick;
- 2i wording;
- PluginState `own`;
- version 0.4.0 in `plugin.json` and `marketplace.json`.

Every name in the 2j removal list is gone (grep).

In the code but not in §3:
- A Skill tool call sets the ticket before the skill runs (`onSkill` before `next(e)`, :714). It sets the ticket even if the Skill call then fails.
- A typed command refreshes before `next(e)` (:747).
- `isFailed` applies to Bash too (:730). The README states the failure rule only for file tools.
- `isOwnSet` is also set when a listed ticket is disarmed (through `setOwn`). Its doc comment (:25) says "a skill call, a write or a restore".

All four are harmless. Nothing in §3 is missing from the code.

## 3. Findings

**F1 (false claim, README:41 and :44; code register.tsx:188 with model.ts `markerTicket`).** A write is matched to a listed marker by ticket name, not by path. So a Write outside every scanned tree takes the ticket of a same-named marker that another session wrote. This contradicts "whose path is a marker in a tree the mod scans" and "A marker the mod does not list is not taken: one outside the trees it scans". It also cuts across "A marker another session writes is never taken". The code follows §2d literally; the README claims more.

Repro (probe P2 in `mod2` tests): `world(on, two())`; `skill($, 'plan https://tracker/x/1')`; `Write /scratch/fx/.shawarma/active-wt-1` → rows `["other tree: wt-1 · trivial"]`. P2b, a session that never called the skill, writing `/tmp/fixture/.shawarma/active-main-1` → `["main-1 · trivial"]`.

Plausible case: a lane copies a real marker into a scratch fixture. Fix options: compare paths (`under(root, '.shawarma/active-<t>')` of the listed entry), or reword the README.

**F2 (error surface, low; register.tsx:157 `ownNow`, :168 `setOwn`).** `$.state` reads and writes of `own` are not bounded. If `state.get` of `own` never answers, a Skill call never returns.

Repro (P7): a hold on `state.get` for key `own`, then `skill($, 'run wt-1')` → still pending after 12 s of engine time. The base's Skill call read 0 ms, because the base did not hook Skill. The rows and hidden atoms already use the same unbounded pattern, and the README's 2-second limits cover only session and store calls. So this is a residue to list, not a contract break.

**F3 (error surface, as listed, for the record).**
- Store `get` never answers (P4): every update waits 2,000 ms. That holds for the Skill call and for each of bash ×3, forever, because restore fails each time and `restoredFor` is never set. Rows are still drawn.
- `set` never answers (P5): every update waits 2 s; rows drawn.
- `session.id` never answers (P6): every update waits 2 s; rows drawn; store empty.
- `get` rejects (P8): no wait, no entry written, rows drawn.

The base (mod3) reads the same 2,000 ms per Write/Bash update for P4, P5 and P6. New in 0.4.0: Skill calls now pay it too (base 0). Nothing reaches the person but latency and the debug log, as §3 says. The README dropped the base's "first update waits at most about 6 seconds for the store" and now states no bound on store waits per update.

**F4 (doc comment, low; register.tsx:176 settle "Never throws").** `await $.clock.now()` (:196) is not caught. An odd `store.set` answer (P3/P3d: `undefined`, `null`, a string) did not reach :205 `out.isSet`: the kit turned it into a failure. The reading was 3 sets in 3 refreshes, rows drawn, against 1 set for the control. So "never throws" holds for store faults and is unproven for a clock rejection.

**F5 (ambiguous prose, README:50).** "A saved entry not updated for 30 days is deleted, and so are the entries version 0.3 saved" reads as if 0.3 entries are deleted outright. T35 pins that a young `claims:` entry is kept. The CHANGELOG ("Claims saved by 0.3.x are deleted after 30 days") is accurate.

## 4. Claims check

Statuses: pinned = a test holds it; probed = I ran a probe; external = depends on the engine, no test; unsupported; false.

**README "Which runs a session shows"**

| claim | status |
|---|---|
| own ticket shown; others hidden by default | pinned T1, T9, T24, O49 |
| `others` can count or show them | pinned T20, T23 |
| last call names the ticket; typed `/shawarma`, `/<plugin>:shawarma` | pinned T1, T3, T5 |
| Skill tool with `shawarma` or `<plugin>:shawarma` | pinned T2 |
| "an orchestrator sends into the session" | external (spike Q2); no test separates it from T2 |
| word must open the args | pinned T6 (M12, M17) |
| 255-byte cap | pinned T48, T54 (3-byte characters unpinned, O3) |
| `retro` or bare `run` leave the ticket | pinned T6 |
| subagent call leaves it | pinned T4; probed P12 (existing ticket kept: `["main-1 · trivial"]`) |
| last call wins | pinned T5 |
| marker in every scanned tree; two trees, current first | pinned T1, T19 |
| marker gone → nothing; pane `no longer active` | pinned T8 |
| an argument naming no marker → first own listed write taken | pinned T16, T49 |
| never-called or forked session takes its first write | pinned T30 |
| Write/Edit/NotebookEdit "path is a marker in a tree the mod scans" | false (F1, P2) |
| relative path against the cwd | pinned T14 |
| a failed call writes nothing | pinned T14, T57 |
| Bash: "2.1.337 listed none at all in our tests" | external (lane A2 and the planner rerun) |
| "not taken: one outside the trees it scans" | false (F1) |
| "or one the call deleted" | pinned T50 (same-name caveat as F1) |
| listed ticket stops later writes, even after it goes | pinned T17, T51 |
| "or the session has taken a marker it wrote" | unsupported by tests (O45 survives); probed true on code |
| only the next skill call changes it | pinned T5, T51 |
| a subagent's writes count | probed P1: `["other tree: wt-1 · trivial"]`, true, no test |
| another session's marker "never taken" | false in the name-collision case (F1). The Bash case cannot run (A2). T10 has a weak oracle. |
| survives `/clear` | pinned T31, T32 |
| `--resume` brings it back | pinned T29 |
| resumed session watches again | pinned T55 |
| a skill call before the read wins | pinned T52 |
| fork finds no parent entry | pinned T30 |
| a session that never had a ticket saves nothing | pinned T28, Q6-9 |
| each session or store call gives up after 2 s | probed P4, P5, P6: 2,000 ms each |
| 30-day prune; "and so are the entries version 0.3 saved" | pinned T35; ambiguous (F5) |
| prune stops 2 s after start | pinned U-tests (base) |
| at most six session asks, 12 s | pinned T46 (observed 4 and 5) |
| skips an unreadable or unset entry | pinned U-tests |
| `other tree:` label | pinned T1 |

**Rows section**

| claim | status |
|---|---|
| own rows, then others when `full` | pinned T23 |
| current tree first, then newest first, within each group | partly; within-own order unpinned (O42) |
| a marker past the 50th tree is not found | probed P11: `["1 worktree not scanned"]`, true; also lane A8 |
| `1 other run` / `<n> other runs`, own tree or another | pinned T20, C4, M9 |

Note: the count includes this session's own earlier ticket's marker (P10: `["main-1 · trivial","1 other run"]`). The wording "other sessions' markers" is loose there.

| claim | status |
|---|---|
| updates after each skill call | pinned O40, O41 |
| a row may come from another session on the same ticket | pinned T44 |

**Pane**

| claim | status |
|---|---|
| `Other runs:` when `count` | pinned T20, T21, T22 |

**Settings row for `others`**

| claim | status |
|---|---|
| default hidden | pinned T24 (O49), T45 |
| count: dimmed row and pane list | pinned T20, T21 |
| full: row each, after own | pinned T23 |

**CHANGELOG [0.4.0]**

| claim | status |
|---|---|
| base defect | pinned by T9 and T10 red on base (brief §1) |
| typed or Skill tool | pinned T1, T2 |
| "first marker the session's own calls write" | pinned T16, T30; omits "that the mod lists" (T49) |
| `/clear` and `--resume` | pinned T31, T29 |
| hidden by default, count, full | pinned T24, T20, T23 |
| wording and `Other runs:` | pinned M9 |
| 0.3.x claims deleted after 30 days | pinned T35 |

**Doc comments the diff touches**
- `Own` / `isArmed`: pinned T17, T55.
- `parseOwn`: pinned T35, T53.
- `skillTicket`: pinned T6, T7.
- `markerTicket` "else null": pinned in part (T15); O7 survives.
- `fitsName`: pinned T54.
- `isOwnSet` doc: incomplete, but true in effect.
- settle "Never throws": unsupported for a clock rejection (F4).
- `restoredFor` "a failed read never overwrites": pinned T33.
- prune "at most MAX_PRUNE other `ticket:` entries, and `claims:` entries": loose. The cap is 100 for both kinds together (code :258).
- `changedFiles` "only takes fewer markers": true by reading.

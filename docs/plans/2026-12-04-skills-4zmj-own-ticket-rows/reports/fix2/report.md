## Review of fix ede96e2 (shawarma-companion, review round 2), against control 044a6da

**Verdict:** the fix answers F1, F2 and F3 on engine-shaped input, and F6 is now documented. I confirmed F1 live on 2.1.337. The suite, validate and tsc are clean. One new defect comes with the F2 fix (N1): the link-alias lookup waits on a stat after the "is this write still current?" checks. A skill call, a `/resume` or a direct write that lands during that stat is then overridden. The other findings are low, and most are pre-existing.

I wrote nothing in the worktree. Everything is in `/private/tmp/claude-502/s/369727806025/scratchpad/lane-fix2/`:
- `fix/` and `ctl/` are the archives of the two commits.
- `fixa/` and `ctla/` hold the probe copies. In these copies only, I added two commands: `probe-reset` (resets every module variable, as a hot reload does) and `probe-peek`. The probe file is `fixa/tests/attack.test.tsx`, identical in `ctla/`.
- Readings: `r-fix.txt`, `r-ctl.txt`; raw output: `out-fixa.txt`, `out-ctla.txt`.
- The live check is in `live/`.

Probe command: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test /private/tmp/claude-502/s/369727806025/scratchpad/lane-fix2/{fixa,ctla}`. Both runs: 42 pass, 1 fail. The fail is my probe `R-A19 deny-null`: the kit refuses it ("returned a deny that is not a string"). So the engine never passes a non-string `deny`, and `deny !== undefined` is a complete test.

**Kit fact that changes how the old repros read:** a classic event fired with no `session_id` gets the kit's own random uuid. Logged: `{"session_id":"cc1a0405-…","source":"resume",…}`. The old A1, A2 and A9 repros as written therefore name a session the process never switches to. I ran each one as written and also with the `session_id` the engine sends.

### Duty 1: reproductions, fix against control

| Repro | Fix (ede96e2) | Control (044a6da) | Result |
|---|---|---|---|
| A1 as written (start→resume and resume→start) | rows `[]`; own write wt-1 not taken; after `run wt-1`: X=main-1, `leaving:"X"` | identical | Equal. The input names a session that never comes (see N4). |
| A1, `session_id:'X'`, start→resume | rows `["main-1"]`; after `run wt-1`: X=**wt-1**, `leaving:null`, `restoredFor:"X"` | rows `[]`; X=main-1, `leaving:"X"`, `restoredFor:null` | Fixed |
| A1, `session_id:'X'`, resume→start | the same as start→resume | the same as start→resume | Fixed |
| A2 as written | rows `[]`; Y stays wt-1 | identical | Equal (same reason) |
| A2, `session_id:'Y'` | after resume: `["other tree: wt-1"]`; after `run main-1`: Y=**main-1** | `[]`; Y stays wt-1 | Fixed |
| A9 as written | `[]`; c-1 not taken | identical | Equal |
| A9, `session_id:'X'` | `["main-1"]`, X=main-1, Y=wt-1 | `[]` | Fixed |
| A10 (alias Write) | `["new-1 · trivial"]` | `[]` | Fixed |
| A19 `{result:'ok', deny: undefined}` | `["other tree: wt-1"]` | `[]` | Fixed |
| A19 `{deny:'no'}` and `{isError:true}` (guards) | `[]` | `[]` | Unchanged |
| A20 (write during the pending Skill call) | `[]`, and still `[]` later | `[]` | Equal by design: F6 is a README-only fix (README:39, "before the skill call returned"). The behaviour matches the new wording. |

**New tests (3b86071) run against the control code:** 8 of 9 fail there: W3-13 ×2, W3-14 ×2, W3-19, W3-15, W3-17, W3-18. So they can tell the fix from the control. W3-16 (`--continue`) passes on the control too, so it is a guard, not a liveness test.

**Live, 2.1.337, headless haiku, scratch repo** (`live/run.sh fix|ctl`; instrumented copies log each refresh and each classic event):

| Step | Fix | Control |
|---|---|---|
| S1 Write `.shawarma/active-live-1` | own live-1, stored live-1 | the same |
| `--resume ID` (event `sid == now == ID`) | rows `["live-1"]`, `leaving:null`, the stored `at` refreshed | rows `[]`, `leaving:ID`, `restoredFor:null`, `at` stale |
| 2nd `--resume` + Write live-2 | rows `["live-1"]` (restored and listed, so live-2 is rightly not taken), `at` refreshed | rows `[]`, still stuck |
| `--continue` | event sid=ID while `now` = a fresh id; one refresh with `leaving`=fresh, then the id switches; rows `["live-1"]` | the same (works by luck) |

### Duty 2: call sites at the fix head (all in `hooks/register.tsx`)

**Changed or new code**
- **`onResume`**: defined at :199, called only at :828. It replaces `forget`, and nothing calls `forget` any more. Changed:
  - It does nothing when `target === restoredFor`.
  - It sets `leaving` only when `$.session.id` differs from `target`.
  - It returns whether it acted.
- **Classic `SessionStart` hook** (:826-832): changed. It now needs a non-empty string `session_id`, and it refreshes only when `onResume` acted.
- **`leaving`**:
  - :189 declared.
  - :203 written. Changed: it is now null when the id already equals the target.
  - :227 and :228, read and cleared in `settle`: unchanged.
- **`restoredFor`**:
  - :200 read. New.
  - :208 reset in `onResume`: now only when `onResume` acts.
  - :229, :230 and :252 in `settle`, and :764 in `session.start`: the code is unchanged. Their outcome after a same-session resume differs, because `restoredFor` is no longer reset then.
- **`isRefused`**: defined at :739, one call at :786 (the Skill path). Changed: `deny: undefined` no longer counts as a refusal. The typed-command path (:819-823) does not use it and is unchanged.
- **`settle`'s alias lookup** (:239-245): new. It runs only while armed, when the written path matched no listed marker, and only when the write is current at the earlier check (:236).
  - Callers of `settle`: :582 (`snapshot`) can now run the loop and pay stats. :693 (the 15 s check) passes `NO_WROTE`, so the loop never runs there. B12 confirms the check makes the same file calls on fix and control.
- **`realOf`**: defined at :157, unchanged. New call at :242. The call at :402 (`discover`) is unchanged.
- **`byPath`**: built at :577-580, unchanged. Read at :238 (unchanged) and at :243 (new). `under` (model.ts:131) is unchanged and has a new call at :243.

**State `onResume` resets, now only when it acts**
- `skillSeq`: :207. Its other uses (:236, :753, :792) are unchanged.
- `own`, `isOwnLoaded`, `isOwnSet`, `stored`: :204-209.

**Unchanged:** `session.start` (:760-777) and `restore` (:284).

### Duty 3: attack readings, fix against control
Probes are in `fixa/tests/attack.test.tsx`. A1 ("SAME") means the fix and the control read the same.

| Probe | Fix | Control |
|---|---|---|
| B1 in-process `/resume` Y→X (event X, id still Y, then X) | between `[]`; after `["main-1"]`, X=main-1, Y=wt-1 | SAME |
| B2 round trip Y→X→Y | `["other tree: wt-1"]`, X=main-1, Y=wt-1 | SAME |
| B3 two events to X before the id changes | `["main-1"]` | SAME |
| B4 id→X, a refresh, then the event | `["other tree: wt-1"]`, X=**wt-1**, `leaving:null` | `[]`, X=wt-1, `leaving:"X"` (stuck) |
| B5 hot reload (reset + `session.start`) inside the leaving window | X=**wt-1** (Y's ticket) | SAME |
| B6a store unreadable, `/resume` of the running session | `[]`, ticket lost | `[]` |
| B6b reload without `session.start`, then `/resume` Y | `["other tree: wt-1"]` | `[]` |
| B6c armed by a link; reload; `/resume` Y; then a write | `["n-1"]` | `[]` |
| B8 in-process Y→X, `session_id` 42 / null / '' | X=**wt-1** (Y's ticket leaks) | `["main-1"]`, X=main-1 |
| B8c `$.session.id` fails at the event | X=wt-1 | SAME |
| B10 slow alias stat; `run main-1` lands meanwhile | first `["main-1"]`, then **`["new-1"]`**, and later still new-1 | `["main-1"]` throughout |
| B10b slow alias stat; `/resume` to X meanwhile | at X: `["new-1"]`, X=**new-1** | `["main-1"]`, X=main-1 |
| B14 slow alias write, then a direct b-1 write | `["b-1"]`, then **`["new-1"]`** | `["b-1"]` |
| B11a direct in-tree write while armed | 0 resolve stats, 3 calls | SAME |
| B11b marker write outside the trees while armed | 1 stat `/elsewhere/.shawarma`, 3 calls | 0 stats, 2 calls |
| B11c Bash changing 30 out-of-tree markers | 30 stats, 32 calls | 0 stats, 2 calls |
| B11d 3 markers in a folder whose stat hangs | the Bash call answers at **5750 ms** (fake time) | 0 ms |
| B11e not armed, out-of-tree write | 0 stats | SAME |
| B12 one 15 s check tick | `list /repo/.shawarma`, `list /repo/.worktrees/w/.shawarma` | SAME |
| B13 stat rejects on the first path; the second is a direct marker | `["main-1"]` | SAME |
| B13b alias first, direct second, same Bash call | `["main-1"]` (the direct one wins over the earlier alias path) | SAME |
| B18 alias, where the tree's `.shawarma` is itself a link | `[]` | SAME |
| B15 `/clear` with a new id C | wt-1 kept, C=wt-1 | SAME |
| B15b `/clear`, a skill call, `/resume` Y | Y=wt-1, C=main-1 | SAME |
| B16 compact and fork sources | no change | SAME |
| B19 `--continue`, a skill call while the fresh id answers | wt-1 kept; X=wt-1; nothing stored under the fresh id | SAME |

**N1 (new, from the F2 fix).** The alias loop (:240-245) awaits `realOf` after both checks that decide whether a write may still set the ticket: the write-sequence check (:236) and the armed check (`now0.isArmed`). After the await it calls `setOwn` with no second check. Three things can land during the stat, and the earlier write then overrides each:
- A later skill call: B10. The 3a-F2 rule ("a write from a call that started before the skill call takes nothing") is broken.
- A `/resume`: B10b. The write is stored under the resumed id, which is the 3a-F1 leak again.
- A direct write that has already set the ticket and stopped the watch: B14.

In the control nothing between the check and `own = next` waits on I/O. Reaching this needs a slow stat plus a concurrent call: a subagent's Write next to a main-session Skill call, or a typed command. Likely fix: after the loop, check again that the write is current (`wrote.seq === skillSeq`), that `own.isArmed` still holds and that `leaving` is unchanged, before `setOwn`. Or resolve the paths before those checks.

**N2 (cost, new).** Each written marker path that matched no listed marker gets one stat while the session is armed. The stats run one after another, each capped at 2 s, with no memo per folder. A fresh session is armed by default (`NO_OWN`). The cost lands on the tool call's return. The 15 s check is unaffected.

### Duty 4: suite, validate, tsc on the fix
- `claude plugin test …/lane-fix2/fix/mods/shawarma-companion` → `387 pass / 0 fail / Ran 387 tests across 1 file. [25.67s]`, exit 0. All of W3-13…W3-19 pass.
- `claude plugin validate` (same dir) → `✔ Validation passed`
- `~/.npm-global/bin/tsc -p …/lane-fix2/tsconfig.json` (the tsc-head config pointed at the archive) → exit 0, no output.
- The CHANGELOG is not touched by this fix (0.4.0 is unreleased; the README carries the F6 wording).

### Findings

| id | summary | fix vs control reading | regression or pre-existing | severity |
|---|---|---|---|---|
| N1 | The alias lookup awaits a stat after the sequence and armed checks and never checks again, so a skill call, a `/resume` or a direct write during the stat is overridden | B10 `new-1` vs `main-1`; B10b X=`new-1` vs `main-1`; B14 `new-1` vs `b-1` | Regression (new with the F2 fix) | Low–medium |
| N2 | One stat per unmatched marker path while armed, one after another, each up to 2 s, no folder memo; delays the tool call's return | B11c 30 vs 0 stats; B11d 5750 vs 0 ms; B11b 1 vs 0 | Regression (cost) | Low |
| N3 | A resume event whose `session_id` is not a non-empty string is ignored, so Y's ticket leaks into X (types say `session_id: string`, always) | B8 X=`wt-1` vs `main-1` | Regression, malformed input only | Low |
| N4 | An event naming a session the process never switches to leaves `leaving` set for good (the old repros as written, kit-default uuid) | A1/A2/A9 as written: equal (`leaving` stuck) | Pre-existing | Low |
| N5 | A hot reload inside the leaving window stores Y's ticket under X | B5 X=`wt-1` on both | Pre-existing (fix1-F5) | Low |
| N6 | With the store unreadable, `/resume` of the running session wipes the ticket (W3-14 holds only when the read succeeds) | B6a `[]` on both | Pre-existing | Low |
| N7 | The id changes and a refresh runs before the event: Y's ticket is stored under X (not the live order). The fix no longer gets stuck. | B4 X=`wt-1` on both; fix `leaving:null` vs control stuck | Pre-existing, improved | Low |
| N8 | `$.session.id` failing at the event leaks Y's ticket into X | B8c X=`wt-1` on both | Pre-existing | Low |
| N9 | In one Bash call, a direct match on a later path beats an alias match on an earlier path | B13b `main-1` on both | Observation | Low |
| N10 | An alias write is not taken when the tree's `.shawarma` is itself a link | B18 `[]` on both | Pre-existing gap | Low |
| F1–F3 | Startup and same-session resume, alias Write, `deny: undefined` | fixed: see the Duty 1 table and the live check | — | resolved |
| F6 | A write during the pending Skill call is not taken | `[]` on both; the README now says so | Documented | resolved (docs) |

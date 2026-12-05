## Review of fix 5f6bb91 (mods/shawarma-companion, skills-4zmj, review round 1)

**Verdict: the fix breaks startup `--resume`.** I confirmed this live on 2.1.337. `claude --resume <id>` no longer brings back the session's ticket. It also stops the session from taking any new ticket for the rest of the process. The eight reproductions do pass on the fix. The full suite and tsc are clean.

All files are in `/private/tmp/claude-502/s/369727806025/scratchpad/lane-fix1/`. I wrote nothing in the worktree.
- `fix/` and `ctl/` are archives of 5f6bb91 and b063404.
- `fixp/` and `ctlp/` hold the reproductions: the lane-3a probes, the lane-3b mod2 probes, and P1-engine.
- `fixa/` and `ctla/` hold my attack probes. In these copies only, I added two probe commands: `probe-reset` (a hot-reload reset) and `probe-peek`.
- Output files: `run-fix.txt`, `run-fix2.txt`, `run-ctl.txt`, `atk-*.txt`, `atk2-*.txt`, `suite-fix.txt`.

Test command: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test <dir>`

---

### Duty 1: reproductions, fix against pre-fix control

| Finding | Probe | Fix (5f6bb91) | Control (b063404) | Result |
|---|---|---|---|---|
| 3a-F1 | P1-variant (raises no SessionStart) | wt-1 kept under X | the same | Equal to control. The probe never raises the event the fix listens for. |
| 3a-F1 | P1-engine (I added it: SessionStart resume with the old id, then the id changes) | between: `[]`; after: `["main-1"]`, X=main-1, Y=wt-1 | after: `["other tree: wt-1"]`, X=wt-1 | Fixed |
| 3a-F1 | P1-control, P1-b | main-1 | main-1 | Unchanged guard |
| 3a-F2 | P2-variant, after the held write settles | `[]`, stored c-1; at the end `["c-1"]` | `["b-1"]`, stored b-1 | Fixed |
| 3a-F3 | P3-variant, P3-deny, P3-typed | `["main-1"]` in all three | `["other tree: wt-1"]` in all three | Fixed |
| 3a-F4 | P4-variant | "wt-1: not shown (not this session's ticket)" | "…(past the 20-row limit)" | Fixed |
| 3a-F5 | P5-typed, time the call beneath runs | ranAtMs 0 | 3750 | Fixed (see the A18 caveat below) |
| 3a-F6 | P6-kit-cjk resume | `[60]`, peer entry kept: true | `[]`, peer entry kept: false | Fixed |
| 3a-F6 | P6-kit-ascii | unchanged | unchanged | Guard |
| 3b-F1 | P2 | `[]` | `["other tree: wt-1"]` | Fixed |
| 3b-F1 | P2b | `[]` | `["main-1"]` | Fixed |
| 3b-F2 | P7, time for the Skill call to answer | 6000 ms | -1 (never) | Fixed |

- **P4 in the lane-3b set:** it timed out once at the kit's 5 s wall limit while two suites ran in parallel. Re-run alone, it passed (`run-fix2.txt`, exit 0).
- **P7:** the Skill call takes 6 s because three `$.state` calls are each cut off at 2 s. The README promises no bound on `$.state` waits, so this is an observation only.

---

### Findings

#### F1. A startup `--resume` loses the ticket for the whole process
This shows wrong output and leaves the mod in a stuck state.

**Where:**
- `hooks/register.tsx:195-205`: `forget` sets `leaving` to whatever `$.session.id()` answers.
- `hooks/register.tsx:220`: `if (id !== null && id === leaving) return ownNow($)`.
- `hooks/register.tsx:811-817`: the `classic.SessionStart` hook.
- `hooks/register.tsx:745`: the `session.start` handler does not clear `leaving`.

**What happens:**
1. At process start, `claude --resume X` raises classic SessionStart with `source: 'resume'`.
2. At that moment `$.session.id()` already answers X, so `forget` sets `leaving = X` and clears `own`.
3. The id never changes after that, so `settle` returns early on every later update.
4. As a result, nothing is restored. The session's own marker writes are never taken. The store is never written again, so its `at` stays old and the entry ages toward the 30-day prune.

This contradicts the README ("so `--resume` brings it back") and the CHANGELOG ("`--resume` and `/resume` bring back the resumed session's own").

**Live event probe** (`lane-fix1/live/probe`, 2.1.337, `-p`, haiku):
- `--resume 5e0248ce…`: classic.SessionStart `{source: "resume", session_id: "5e0248ce…"}`, and `$.session.id()` = `5e0248ce…`. Then session.start, with the same id.
- `--continue`: the event's `session_id` = `5e0248ce…`, but `$.session.id()` = `25ec81da…` (a fresh id). Then session.start with `5e0248ce…`. This path works, but only by luck.

**Live end-to-end run** (`lane-fix1/live/run.sh fix ctl`, with an instrumented copy that logs at each refresh):
- Fix, session 1 (relative Write of `.shawarma/active-live-1`): own `{live-1, disarmed}`, stored live-1.
- Fix, after `--resume`: `leaving` = own id, own `{null, armed}`, `restoredFor: null`, rows `[]`.
- Fix, after a second `--resume` plus a Write of `.shawarma/active-live-2`: still `leaving` = own id, own null, rows `[]`, stored still live-1 with the old `at`.
- Control, after `--resume`: own `{live-1}`, rows `["live-1"]`, the stored entry's `at` refreshed.

**Minimal fake-engine repro** (A1 in `fixa/tests/attack.test.tsx`):
```
store ticket:X={main-1}; world(..., { store, id: 'X' }); on('classic.SessionStart', () => ({}))
await $.session.start({source:'resume',cwd:ROOT}); await $.classic.SessionStart({source:'resume'})
await bash($,'true')   // fix: []      control: ["main-1"]
await write($, `${WT}/.shawarma/active-wt-1`, …)   // fix: [] (not taken)
await skill($,'run wt-1'); await bash($,'true')    // fix rows wt-1, but store X stays main-1 (control: wt-1)
```
The event order makes no difference: session.start first or SessionStart first gives the same readings.

**Same root cause:**
- **A2:** `/resume` of the session already running (the id stays Y). Fix: rows `[]` after the resume. A later skill call to main-1 draws its row, but store Y stays wt-1 forever. Control: store Y = main-1.
- **A9:** the id has already changed when the event arrives. Fix: rows `[]`, the own write c-1 is not taken, and X's main-1 is never restored. Control kept wt-1, the 3a-F1 defect.

**Hint for the owner:** the classic event carries `session_id`, the id being resumed to. Comparing it with `$.session.id()`, or binding to it, would separate this case from the in-process case.

#### F2. A Write through a link alias of a tree is no longer taken
This shows wrong output, and it is a regression against the control.

**Where:** `register.tsx:562-567`. `byPath` holds only `under(root)` and `under(real)`. The write path is compared to them as a plain string.

**Repro (A10):** trees `[/repo]`, link `/alias → /repo`. Call `plan https://tracker/1`, then `Write /alias/.shawarma/active-new-1`, which lands in /repo.
- Fix: `[]`
- Control: `["new-1"]`

The README says a Write "whose path is a marker in a tree the mod scans" is taken. Common real case: `/tmp/…` against git's `/private/tmp/…`.

Lexical forms do match on both builds: `..`, `//`, `./`, a trailing `/` (A11), a subagent's relative `../` from its own cwd (A12), and a Bash changed file with `..` (A13).

#### F3. A result object with a `deny` key set to undefined counts as refused
Low severity, wrong output. **Where:** `register.tsx:726`, `'deny' in result`.

**Repro (A19):** the Skill result `{result:'ok', deny: undefined}`.
- Fix: `[]`
- Control: `["other tree: wt-1"]`

#### F4. The typed command's answer still waits for the refresh
Observation; the liveness reading equals the control's.

**Repro (A18):** a hung store and git, typed `run main-1`.
- Fix: `{ranAt: 0, doneAt: 3750}`
- Control: `{ranAt: 3750, doneAt: 3750}`

The command beneath now runs at once, but `register.tsx:804-808` awaits the refresh before returning the result. So if the engine waits for the command's result, the user-visible delay is unchanged. The Skill tool path behaved this way before the fix too.

#### F5. A hot reload between `/resume` and the id change brings back 3a-F1
Low severity: the window is narrow.

**Repro (A8, `probe-reset` command in `fixa`):** Y on wt-1, SessionStart resume, reset, update, id → X.
- Fix: X = wt-1, rows wt-1
- Control: the same

`leaving` is a module variable, so the reset loses it. Then `restore(Y)` puts Y's ticket back, and it is written under X.

#### F6. A write that starts while the Skill call runs is never taken
Observation. The README rule, "a write from a call that started before the skill call does not count", is ambiguous for this timing.

**Repro (A20):** a Write that starts while the Skill call is still pending.
- Fix: `[]`, also after a later bash call
- Control: `["new-1"]`

`skillSeq` is bumped only after `next(e)`. A write in that window keeps the old seq.

---

### Duty 2: call sites in fix/hooks/register.tsx, and whether each caller holds its contract

**Core functions**
- **`settle`** (snapshot :568; stale :679 with `NO_WROTE` and an empty Map): holds, except the `leaving` early return at :220 (F1).
- **`snapshot`** (refresh :616): holds. Readings: P2, P2b, W3-7.
- **`refresh`** (stale :669, :677, :699; session.start :760; Skill :771; writers :788, the only caller that passes `Wrote`; turn.complete :797; command.run :806; SessionStart :814): holds.
- **`pick`** (:569; :680 reads only `.signature`): holds.
- **`reasonFor`** (Pane :873). Holds in all three modes:
  - hidden (P4): "not this session's ticket"
  - count (A14): "not this session's ticket"; control said "past the 20-row limit"
  - full (A15): "past the 20-row limit"
- **`Scan` / `NO_SCAN`** (:75-76, :620, :633, facts :571): `shown` is always set. Holds.

**Name limit**
- **`fitsName`** (`parseOwn` model.ts:69; `onSkill` :737): holds. A17 readings:

  | Input | Fix | Control |
  |---|---|---|
  | `''` | true | true |
  | `a`×248 | true | true |
  | `a`×249 | false | false |
  | 😀×124 | true | false |
  | 😀×124 + `a` | false | false |
  | lone surrogate ×248 | true | false |
  | NFD `é`×124 | true | false |
- **`MAX_NAME_UNITS`**: used only in `fitsName`. No `MAX_NAME_BYTES` is left in the mod. Plan body §2 and §3 still say bytes; §9 D9 amends that.
- **`parseOwn`** (restore :272; prune :308): holds. A 100-character CJK entry is now kept and restored (P6-kit-cjk, W3-6).

**Skill calls and resumes**
- **`onSkill`** (:771, after `next` and `!isRefused`; :806, after `next`): holds. Readings: P3 ×3, A20.
- **`isRefused`** (:771 only): F3.
- **`forget`** (:813 only): F1.
- **`leaving`** (:189, :197, :220-221): never cleared by session.start (:745). F1.
- **`skillSeq`** (:201, :229, :738, :777): holds. Readings: P2-variant, A4, A8c.
- **`Wrote` / `NO_WROTE`** (:36-37, settle, snapshot and refresh defaults, :679, :787): holds.
- **`ownNow`** (setOwn :179, settle :220 and :226, restore :273): holds. Bounded, per P7.
- **`setOwn`** (settle :232, restore :275, onSkill :737): holds.

**Hooks**
- **`command.run`** (:804): holds for P3-typed and P8. F4 applies.
- **`tool.call`** (:764): holds.
- **`classic.SessionStart`** (:811): holds for an in-process `/resume` (P1-engine, A3, A4, A5, A5b, A6, A7). Fails for a startup `--resume` (F1, live).

---

### Duty 3: other attack readings on the fix, besides the findings above
- **A3** (resume, then a skill call before the id changes): main-1; X=main-1, Y=wt-1. Correct.
- **A4** (resume while a write's update is held): main-1; X=main-1. The write b-1 is not taken. Control took b-1 under X.
- **A5** (Y→X→Z): Z draws wt-1, X keeps main-1. Control left Z with main-1.
- **A5b** (two resumes, then the id changes): main-1. Correct.
- **A6** (`/clear` after a resume): X2=main-1. Correct.
- **A7** (resume to an id with no stored entry): rows `[]`, nothing stored, then the own write main-1 is taken. Correct.
- **A8b** (reset with no resume): ticket kept from `$.state`. Correct.

---

### Duty 4: suite and tsc
- Suite on `fix/`: 378 pass, 0 fail, exit 0 (`suite-fix.txt`).
- tsc: `lane-fix1/tsconfig.json` extends `fix/tsconfig.json`, with the 2.1.336 d.ts plus `register.tsx`, `model.ts` and `types/index.d.ts`. `~/.npm-global/bin/tsc -p` exits 0 with no output.
- No regression test covers a startup `--resume` with classic SessionStart. W3-1 and W3-2 raise the event only with the old id.

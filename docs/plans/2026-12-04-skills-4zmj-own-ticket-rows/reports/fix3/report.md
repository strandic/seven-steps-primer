## Review of fix 93501f7 (shawarma-companion, review round 3, fix2-N1), against control ede96e2

**Verdict:** the fix closes N1. B10, B10b and B14 now give the right result, and all three still fail on the control. No legitimate alias write is dropped that a direct write would keep. The suite, validate and tsc are clean. One narrow race is left (R1). It is pre-existing, and the fix does not cover it: a skill call sets the ticket a moment before it bumps `skillSeq`. An alias stat that answers in that gap still overrides the skill call. Everything else is low, pre-existing, or the intended new behaviour.

I wrote nothing in the worktree. Everything is in `/private/tmp/claude-502/s/369727806025/scratchpad/lane-fix3/`:
- `fix/` and `ctl/` are the archives of 93501f7 and ede96e2.
- `fixa/` and `ctla/` are the probe copies. They carry the previous lane's `probe-reset` and `probe-peek` commands (`probe.patch`).
- The probe file is `fixa/tests/attack.test.tsx`; `ctla/` holds an identical copy. It holds B10, B10b, B14 and B11a–e from lane-fix2, plus my C1–C11.
- Raw output: `out-fixa.txt`, `out-ctla.txt`. Readings: `rf.txt`, `rc.txt`.

Probe command: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test /private/tmp/claude-502/s/369727806025/scratchpad/lane-fix3/{fixa,ctla}`. Both runs end with `30 pass / 0 fail / Ran 30 tests across 1 file`, exit 0. The probes print readings; they assert nothing.

### Duty 1: N1 reproductions, fix against control

| Probe | Fix (93501f7) | Control (ede96e2) | Result |
|---|---|---|---|
| B10: slow alias stat; `run main-1` lands meanwhile | after the write lands: `["main-1"]`, own main-1; later still `["main-1"]` | `["new-1"]`, own new-1; later still `["new-1"]` | Fixed |
| B10b: slow alias stat; in-process `/resume` to X meanwhile | at X: `["main-1"]`, X=main-1 | `["new-1"]`, X=new-1 | Fixed |
| B14: slow alias write, then a direct b-1 write | after the alias lands: `[]`, own b-1; at the next call: `["b-1"]` | `["new-1"]`, own new-1; next call: `["new-1"]` | Fixed. The brief `[]` is a stale listing (C11, pre-existing). |
| B11a: direct in-tree write while armed | 0 resolve stats, 3 calls | same | Equal (not in scope) |
| B11b: out-of-tree marker write | 1 stat `/elsewhere/.shawarma`, 3 calls | same | Equal: N2 is untouched |
| B11c: 30 out-of-tree markers | 30 stats, 32 calls | same | Equal: N2 is untouched |
| B11d: 3 markers, hanging stat | done at 5750 ms | same | Equal: N2 is untouched |
| B11e: not armed | 0 stats, 3 calls | same | Equal |

The B11 probes are equal by design. The fix adds no file calls; it adds only one in-memory read after the loop. N2, the cost, is still open.

**The fix's own tests (W3-20/21/22, in 3c2c18c), run on the control code** (`ctlnew/`): `387 pass / 3 fail`. The three that fail are W3-20, W3-21 and W3-22, so all three are liveness tests.

**Mutants.** I removed one condition of the fix at a time and ran the full suite:
- Without `wrote.seq !== skillSeq`: `389 pass / 1 fail`. W3-21 fails.
- Without the `isArmed` check: `389 pass / 1 fail`. W3-22 fails.

So each condition is pinned by a test. W3-20 alone would pass without the sequence check, because `run main-1` names a listed marker and its own refresh disarms the watch.

### Duty 2: call sites at the fix head (93501f7)
- **`isAlias`** (new local): `register.tsx:240` declared, `:245` set, `:246` and `:249` read. New.
- **`skillSeq`**:
  - Declared at `:34`.
  - `:207` (`onResume` bump), `:757` (`onSkill` bump), `:796` (captured at the start of a write call) and `:236` (filter): unchanged.
  - `:249`: new read.
- **`wrote.seq` / `Wrote`**:
  - `:36` type and `:37` `NO_WROTE` (seq -1), unchanged.
  - Built at `:806`, unchanged. Read at `:236`, unchanged.
  - Read at `:249`: new.
- **`ownNow`**:
  - Defined at `:169`, unchanged.
  - Callers `:179` (`setOwn`), `:227`, `:233` and `:291` (`restore`): unchanged.
  - `:249`: new call.
- **`setOwn`**:
  - Defined at `:178`.
  - `:250`: same call; it now runs only if the re-check passes.
  - `:293` (`restore`) and `:756` (`onSkill`): unchanged.
- **`realOf`**: defined at `:157`. Called at `:243` (the alias loop) and `:406` (`discover`). Both unchanged.
- **`byPath`**: built at `:581-584`, passed at `:586`, read at `:238` and `:244`. Unchanged.
- **`under`**: `model.ts:131`. The call at `:244` and the others (`:451`, `:453`, `:461`, `:508`, `:545`, `:580`, `:584`, `:608`) are unchanged.
- **Callers of `settle`**:
  - `:586` (`snapshot`, on every refresh): the only path where `isAlias` can be true.
  - `:697` (the 15 s check): passes `NO_WROTE` and an empty map, so the alias loop and the re-check never run there. Its behaviour is unchanged.
- **Behaviour change**: only one line changes behaviour. An alias match found at `:244` is now dropped when either:
  - a skill call or resume came after the write started (`skillSeq` moved), or
  - `own` stopped watching during the stat: a direct write, another alias write, or the 15 s check finding the own ticket's marker.

  Every other line keeps its behaviour.

### Duty 3: my attacks, fix against control
| Probe | Fix | Control | Reading |
|---|---|---|---|
| C1: `/clear` (new id C, source clear) during the stat | `["new-1"]`, Y=new-1, C=new-1 | same | Equal; correct (D5 keeps the ticket) |
| C2: hot reload (reset + `session.start`) during the stat, after a skill call | `[]`, own `{https://tracker/1, armed}`, skillSeq 0 | `["new-1"]`, own new-1 | Changed: the write is dropped |
| C2b: hot reload during the stat, no skill call before (seq 0) | `["new-1"]` | same | Equal |
| C2d: the same reload, but a direct in-tree write | `[]` | `[]` | Direct writes are dropped the same way, so C2 now matches the direct rule |
| C3: a second alias write (fast stat) lands during the first one's stat | after the 2nd: `["new-2"]`; after the 1st lands: `["new-2"]` | `["new-2"]`, then `["new-1"]` | Fixed: the first marker that resolves wins, as with direct writes |
| C4: one Bash call, two alias markers; `run main-1` lands during the first stat | `["main-1"]` | `["new-1"]` | Fixed |
| C4b: Bash, first stat rejects, second alias path resolves | `["new-2"]` | same | Equal; legit write kept |
| C4c: Bash, two alias markers, nothing concurrent | `["new-1"]` | same | Equal; the first path wins |
| C5a: the 15 s check fires during the stat, nothing changed | own new-1 | same | Equal; legit write kept |
| C5b: the 15 s check fires during the stat after the own ticket's (new-9) marker appeared; the check disarms on new-9 | own **new-9**; next call: new-9 | own new-1 | Changed. The fix follows the rule "a listed own ticket stops the watch". |
| C6: `isError` / `deny` skill call `run main-1` during the stat | `["new-1"]` (both shapes) | same | Equal; a refused call does not drop the write (correct) |
| C7: typed `/shawarma run main-1` during the stat | `["main-1"]` | `["new-1"]` | Fixed |
| C8a: the stat rejects | `[]` | `[]` | Equal |
| C8b: the stat hangs past RUN_MS | `[]` | `[]` | Equal |
| C9a: legit alias write, nothing concurrent | `["new-1"]` | same | Equal |
| C9b: a plain Bash call, a turn end and a band mount during the stat | `["new-1"]` | same | Equal; legit write kept |
| C9c: alias write from a subagent (`agentId`) while armed | `["new-1"]` | same | Equal |
| **C10**: skill `run main-1` whose own-state write (`state.set` of `own`) stalls; the alias stat answers in that gap | `["new-1"]`, own new-1, later still new-1 | same | **Pre-existing residual (R1)** |
| C10, typed `/shawarma run main-1` | `["new-1"]` | same | Same as C10 |
| C10d: a direct write in the same gap | `["main-1"]` | same | A direct write is not affected |
| C11: slow out-of-tree stat (no alias), then a direct b-1 write | after the slow write lands: `[]`, own b-1; next call: `["b-1"]` | same | Pre-existing stale listing |

**R1 (pre-existing, the residual of N1).** `onSkill` (`:756-757`) runs `await setOwn(...)` before `skillSeq += 1`. `setOwn` sets `own` to `{main-1, armed}` and then awaits the state write. An alias stat that answers during that await meets both conditions of the re-check: `skillSeq` has not moved yet and the session is still armed. So the alias write overrides the skill call.

A direct write in the same gap is not affected (C10d), because main-1 is listed. The re-check does not re-apply the rule that a listed own ticket wins.

The gap lasts as long as one `state.set`. On the control the override happens anyway (N1), so this is not a regression.

Two simple fixes:
- In `onSkill`, bump `skillSeq` before `setOwn`.
- Or add to the re-check: drop the alias when the current `own.ticket` is listed.

**C2 (changed behaviour).** In the probe, a hot reload resets `skillSeq` to 0, so an alias write from before the reload is dropped. A direct write is already dropped in the same case on both commits (C2d), so the fix makes the alias path consistent. The probe resets the variables of the same module. A real hot reload loads a new module, while the old call keeps the old variables. So this reading may overstate the real effect.

**C11 / B14 (pre-existing).** A refresh whose listing was taken before the stat writes its rows after a newer refresh. The band then shows stale rows until the next refresh. B14's `[]` on the fix is this effect, not the fix. The control shows the same `[]` in C11.

**Probe note.** In the test fake, `fs.stat` of `/alias/.shawarma` answers only when an `/alias/...` file entry exists. A Write creates that entry, but a Bash `changedFiles` list does not. My first C4/C4b runs hit ENOENT that way; the readings above are from the corrected probes. Lane-fix2's B13b has the same gap. Its finding N9 (a direct match beats an alias match) still holds from the code: the direct lookup at `:238` runs before the alias loop.

### Duty 4: suite, validate, tsc on the fix
- `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test /private/tmp/claude-502/s/369727806025/scratchpad/lane-fix3/fix/mods/shawarma-companion` gives `390 pass / 0 fail / Ran 390 tests across 1 file. [16.18s]`, exit 0. W3-20, W3-21 and W3-22 pass.
- `… claude plugin validate` (same dir) gives `✔ Validation passed`, exit 0.
- `~/.npm-global/bin/tsc -p /private/tmp/claude-502/s/369727806025/scratchpad/lane-fix3/tsconfig.json` (the tsc-head config pointed at the archive) exits 0 with no output.
- The fix commit touches only `hooks/register.tsx` (+5/-1).

### Findings
| id | summary | fix vs control reading | regression or pre-existing | severity |
|---|---|---|---|---|
| N1 | Alias write overrides a skill call, a resume, a direct write, a typed command or a second alias write that lands during its stat | B10 main-1 vs new-1; B10b X=main-1 vs new-1; B14 b-1 vs new-1; C3 new-2 vs new-1; C4 main-1 vs new-1; C7 main-1 vs new-1 | Resolved | — |
| R1 | `onSkill` sets `own` before it bumps `skillSeq`. An alias stat answering during the `own` state write still overrides the skill call. The re-check does not re-apply "listed own ticket wins". | C10 skill and typed: new-1 vs new-1 (expected main-1); C10d direct: main-1 on both | Pre-existing (the residual of N1) | Low |
| C5b | The 15 s check disarms on the listed own ticket during the stat; the alias write is now dropped | own new-9 vs new-1 | Behaviour change, consistent with the design rule | Info |
| C2 | Hot reload during the stat after a skill call drops the alias write (probe reset only) | `[]` vs new-1; the direct-write analog C2d is `[]` on both | Behaviour change, consistent with direct writes | Low |
| C11 | A slow refresh lands a stale listing after a newer one; rows are briefly stale (B14 shows `[]` until the next call) | C11 `[]` on both; B14 `[]` then b-1 | Pre-existing | Low |
| N2 | One stat per unmatched marker path while armed; no per-folder memo | B11b 1/1; B11c 30/30; B11d 5750/5750 ms | Pre-existing (from round 2), not addressed | Low |
| — | Legit alias writes kept: `/clear`, refused or failed skill call, plain Bash, turn end, band mount, subagent write, 15 s check with no change, Bash with one bad and one good path | C1, C2b, C4b, C4c, C5a, C6, C9a–c equal on both | No regression | — |
| — | The stat rejecting or timing out | C8a, C8b `[]` on both | Unchanged | — |

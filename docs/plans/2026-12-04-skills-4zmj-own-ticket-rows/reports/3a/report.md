## Lane 3a (adversarial) report: skills-4zmj at b063404

**Setup.** I worked in `/private/tmp/claude-502/s/369727806025/scratchpad/lane-3a/`. I did not touch the repo or any worktree.
- `control/` is an untouched copy of `mods/shawarma-companion` at b063404. `claude plugin test control` gave `361 pass` / `0 fail` / `Ran 361 tests`.
- `mod/` is the same copy with my probe block appended to `tests/band.test.tsx` as `describe('LANE3A')`. The block's source is `probes.tsx` in the scratch dir. The final run gave `382 pass` / `0 fail` / `Ran 382 tests`; its output is `run2.txt`. The probes print `LANE3A …` lines and assert nothing.
- `p6.mjs` and `p6b.mjs` compare `fitsName` with the real APFS file system on this Mac (node 24, `--experimental-strip-types`).
- Run command: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test <dir>`.
- I made no live headless runs. Every attack below ran on the kit's fake engine or on the real file system.
- Engine facts used as oracles come from `claude-code.d.ts@2.1.336`:
  - session.start "fires once per process … then once per fresh load of one (never `/clear`)".
  - session.end: "after a `/clear` or a resume the process goes on under another [id]".
  - session.load is "raised where `/resume`, `/clear`, `/branch` … swaps this process's own".
  - tool.call: "`next(e)` runs the hooks beneath, then core (the permission prompt, the tool itself)".

### Findings

**F1 (own; forbidden state per §6): a `/resume` inside a running process keeps the old ticket and overwrites the resumed session's stored entry.**
- Cause: an in-process `/resume` changes the session id and fires no `session.start`. `own` and `isOwnSet` live in the module, so `restore` refuses the stored ticket (`isOwnSet` is true and `held.ticket` is not null). `settle` then writes the old ticket under the resumed id.
- Probes P1 (control, then variant). The store holds `ticket:X = {main-1}`.
  - Control (fresh process with id X): `["main-1 · trivial"]`, store X `{"ticket":"main-1"}`.
  - Variant (id Y, `skill 'run wt-1'`, then the id changes to X, then `bash true`): `["other tree: wt-1 · trivial"]`, store X `{"ticket":"wt-1"}`.
  - P1-b (Y had no ticket): `["main-1 · trivial"]`. So the fault needs a ticket already held in the process.
- Effect: the resumed session shows Y's run, which is another session's run, while `others` is hidden. A later `--resume X` in a new process also restores wt-1, because the entry was overwritten. That is §6's "stale ticket after a resume" plus a hidden-mode row of another run.
- Not covered by the brief: S8, D5 and T31 cover `/clear` only, and the Partition row "store: resume" covers `--resume`, a new process. `/branch` takes the same path: it gives a new id and keeps the process's ticket.
- Possible fix: a `session.end` hook can tell `reason: 'resume'` from `'clear'`. Clearing `own` and `isOwnSet` there, but not on `clear`, would keep D5.
- Repro: `probes.tsx` tests `P1-control` and `P1-variant`, appended to a copy of the test file.

**F2 (own; wrong output: the session shows nothing for its own run): a marker write whose refresh finishes after a later skill call takes that marker over the skill call.**
- Cause: `settle` reads `own` after its listings are done. If `own` is armed with the skill's ticket, which has no marker yet, it takes the first listed ticket in the earlier call's `wrote`. The session is then disarmed on that older ticket.
- Probe P2. The first `session.id` call is held so the Write's refresh is still running when `skill 'plan c-1'` comes in.
  - Control (sequential: write b-1, plan c-1, write c-1): `[]`, then `["c-1 · trivial"]`, store `c-1`.
  - Variant: `[]` after the skill call. After the held write settles: `["b-1 · trivial"]`, store `b-1`. After the own Write of `active-c-1`: still `["b-1 · trivial"]`, store `b-1`.
- Effect: "the last call wins" is broken, and the new run never shows until the next skill call. It can happen when a subagent's marker write overlaps a main-session Skill call, and a refresh can take seconds (git, store).
- S7 is a different race: two Skill calls.
- Possible fix: count skill calls, record the count when a write's call starts, and drop `wrote` in `settle` if a skill call came after it.

**F3 (own; wrong output, a row of another session's run while hidden): a refused or failed skill call still switches the ticket.**
- Cause: `onSkill` runs before `next(e)` and never looks at the result. The Write path does check `isError`; the Skill and typed paths do not.
- Probe P3, starting from `run main-1`, then `run wt-1`:
  - Control (allowed): `["other tree: wt-1 · trivial"]`.
  - The engine answers `{isError: true, "Permission to use Skill has been denied."}`: `["other tree: wt-1 · trivial"]`.
  - A hook beneath answers `{deny: "no"}`: `["other tree: wt-1 · trivial"]`.
  - A typed command that fails beneath (`threw HooksError …`): `["other tree: wt-1 · trivial"]`.
- Liveness caveat: every variant reads the same as the control. The probe records each call's result: an error, a deny or a throw. So the switch happens even when the call is refused; the variants did engage.
- Effect: a person who denies `run <other ticket>` sees that other session's run.

**F4 (own; wrong output in the pane): after a switch, the pane says "past the 20-row limit" for a row that is hidden because it belongs to another ticket.**
- Cause: `reasonFor` checks `lastScan.paths`, which holds every listed marker, hidden ones included. The diff made this reachable: in 0.3.8, claims only grew, so a chosen row could not become hidden.
- Probe P4: `run wt-1`, open the pane, then typed `run main-1`.
  - Control (`full`): the pane shows wt-1's content.
  - Variant (`hidden`): the pane reads `wt-1: not shown (past the 20-row limit)` while one row is drawn.
- Oracle: README:100 says that text means "the marker is there, but it is not among the 20 rows shown".

**F5 (own; a delay, not wrong output): a typed `/shawarma plan|run` waits for a whole refresh before the command runs.**
- Cause: the catch-all `command.run` hook awaits `refresh` before `next(e)`. The Skill tool path refreshes after `next(e)`.
- Probe P5, with git `worktree list` hanging and `store.get` and `store.keys` never answering. Engine-clock time until the call beneath ran:
  - typed: `{"ranAtMs":3750}`
  - Skill tool: `{"ranAtMs":0}`
- With more hanging calls the wait grows by 2 s per bounded call, up to the engine's 10-second hook budget. No other command is touched.

**F6 (own; low severity, wrong output after a resume): `fitsName` counts UTF-8 bytes, but APFS on this Mac limits a file name to 255 UTF-16 units. Tickets the mod calls impossible are valid marker names.**
- This is a real file-system reading against D9's "cannot name a marker". `node --experimental-strip-types p6b.mjs <dir>`:
  - `é x248`: fitsName=false, bytes=503, fs `ok, round-trips`.
  - `日 x248`: fitsName=false, bytes=751, fs `ok, round-trips`.
  - `emoji x124`: fitsName=false, fs ok.
  - `é x249` and `emoji x125` (256 or more UTF-16 units): `ENAMETOOLONG`.
  - ASCII matches exactly: 248 ok, 249 `ENAMETOOLONG`.
- Kit probe P6-kit with a ticket of 100 `日` (307 bytes):
  - The live session takes it through the own Write (`markerTicket` has no `fitsName` check) and stores it.
  - On resume the rows are `[]`, and another session's entry for the same ticket is deleted by prune as malformed (`peer entry kept: false`).
  - ASCII control (100 `k`): the row comes back and the peer entry is kept.
- Real tickets are short ASCII ids, so this is unlikely in practice.

### Attacks with no finding

- **Lone surrogates** (P6 corpus `p6.mjs`): `fitsName` matches `TextEncoder` on every case, reversed pairs included. APFS stores lone surrogates as U+FFFD, so such a ticket never matches a listed name. The session stays armed and takes its next own write. U+FFFF and U+10FFFF give `EILSEQ`; NUL gives `ERR_INVALID_ARG_VALUE`; `/` gives `ENOENT`. No file is created for those.
- **P7, prune of `ticket:` and `claims:` keys:**
  - Deleted: `claims:old`, `ticket:old`, `ticket:empty`, `ticket:future`.
  - Kept: `claims:young`, `ticket:young`, `ticket:nullyoung`, the 0.4.0-sketch shape `{ticket, isArmed, at}`, `ticket:slash`, and `other:key`.
  - Mixed versions are safe: 0.3.8's prune filters `key.startsWith('claims:')` only (`git show b2ac905:…/register.tsx:342`).
- **P8 and P8b, does the `command.run` hook alter or swallow another command?**
  - Another command's output passes through: `{"text":"OTHER OUT"}`.
  - With `state.set` throwing (P8b engaged: `{"sets":4}`), the typed shawarma command still answers `{"text":""}` and the row is drawn.
  - No swallowing seen in the kit.

### Not run

- Hot reload: the kit has no reload. Already listed as S9 and A5.
- Live checks of F1 (an interactive `/resume` needs a pty) and F2 (needs real concurrency). Both are reproduced only on the fake, using the engine behaviour quoted from the d.ts above.
- The cell's `NOT RUN` and `enumerate:` lines were none, so nothing beyond the above.

### Oracle check

- F1's oracle is the d.ts text on `/resume` plus §6. It does not share the fake's id function with what it grades. Still, the fake cannot tell `/clear` from `/resume`, and neither can the mod today.
- F4's oracle is README:100.
- F6's oracle is the real file system, independent of `fitsName`.
- F2 and F3 rest on README "The last call wins" and §6's "no row shows another session's run unless `others` says so".

## Attack lane report: skills-4zmj sketch (shawarma-companion 0.4.0)

**Setup.** I ran everything from a copy of the mod at `/private/tmp/claude-502/s/369727806025/scratchpad/lane-attack/mod`. My probes are a block appended to its `tests/band.test.tsx`, under `describe('ATTACK')` and `describe('ATTACK2')`. They print lines starting `ATTACK …`.
- Control (the unpatched sketch copy): `claude plugin test <copy>` gave `348 pass / 0 fail`.
- With the probes added: `378 pass / 0 fail`. The probes print values and assert nothing.
- The live engine was **2.1.337**, not 2.1.336. That is what `claude --version` reports.
- The repository and the worktrees were not touched.

### Sources table (plan.md §2, 8 rows)
1. `d.ts:2464` CommandRunInput: **verified**. Line 2464 is `export type CommandRunInput = {`. `command: string` follows, and `args: string;` is at line 2474.
2. `d.ts:26472` Skill: **verified**. Line 26472 is `Skill: {`, then `skill: string` and `args?: string`.
3. `d.ts:17158` /clear: **verified**. The quote starts on 17157 ("`clear` is how a hook sees a `/clear`: the conversation ends, the process") and goes on through 17158.
4. `d.ts:4820` store file: **verified**. The text matches word for word.
5. `d.ts:4826,4843`: **paraphrased (line numbers)**. The text is verbatim, but the lines are off by one each:
   - "`{ isVersioned: true }`, `{ value, version }` (0 when unset)" is on line 4827.
   - "With `{ ifVersion }` it writes only while the key stands at that version" is on line 4844, and the quote runs into 4845.
6. `reference.md:132`: **verified**. The quote matches, with only the example cut out.
7. s6qg S3/P3: **paraphrased**.
   - The plan says the probes ran on 2.1.325. The s6qg brief says "probes P1–P5 against the real engine 2.1.329" (s6qg plan.md:40).
   - P3 tested writes from the main checkout into a linked worktree (plan.md:44). It did not test "any write outside the cwd's working tree".
   - S3's wording at plan.md:101 does match the quote.
8. spike Q3: **verified**. The fork `15bf96c6…` and parent `cc712bc4…` appear in spike.md:46. `SessionStartInput` fields at d.ts:18204ff are `cwd`, `surface`, `isInteractive`.

Partition rows A2 and A8 are filled below.

### A1: argument sweep
Command: `model.skillTicket('strandic:shawarma', a)` over the inputs. Raw `[input, output]`:

`["",null] [" ",null] ["plan",null] ["run",null] ["plan x","x"] ["run x y","x"] ["Plan x",null] ["PLAN x",null] ["plan\tx","x"] ["plan\nx","x"] ["\nplan x","x"] ["retro",null] ["retro plan x",null] ["--plan x",null] ["plan  x","x"] ["plan x y","x"] ["plan ​x","​x"] ["run W3","W3"] [255-char,"<255 chars>"] [256-char,"<256 chars>"] ["planx",null] ["plan x","x"] ["plan  x","x"] ["run x​","x​"] ["plan x\0y","x\0y"] ["plan ../../x","../../x"]`

My reading of D2 ("args start `plan <token>` or `run <token>`") agrees on every row except these:
- **disagree:** `"\nplan x"` gives `x`. The arguments do not start with `plan`; the sketch's regex skips leading whitespace (`^\s*`).
- **unclear:** `plan\tx`, `plan\nx` and `plan x` give `x`. D2 shows one space; the regex `\s+` accepts any Unicode whitespace, U+00A0 included.
- **noted:** `plan ​x` gives a token starting with U+200B. U+200B is not whitespace, so the token can never match a marker. That is consistent with D2 (any token).
- **256-char token:** `skillTicket` returns it, and `onSkill` turns it into `null`. Probe A1b: the store holds `{"ticket":null,"isArmed":true}`.
- **248-char token:** its row is drawn (A1b-248). A marker's file name `active-<ticket>` is limited to 255 bytes, so 248 characters is the longest ticket a marker can have.

finding A1-a: tokens of 249 to 255 characters, and multi-byte tokens over 255 bytes, also "cannot be a marker's name". The sketch still keeps them as the ticket (armed), while the README draws the line at 255 characters. The behaviour is harmless, because the next own write is still taken.

### A2: does Bash `bashEditDiff.changedFiles` list another process's write? → liveness failure, no reading
Probe mod: `/private/tmp/claude-502/s/369727806025/scratchpad/lane-attack/probe`. It logs every Bash `tool.call` result to `…/lane-attack/a2log`. Runners: `a2run.sh` and `a2run2.sh` in the same folder. Repos (`repo-ign`, `repo-noign`, `repo-ctl`) each have committed `f.txt` and `f2.txt`; `repo-ign` has `.shawarma/.gitignore` holding `*`. An outside shell waited for a sentinel file the command creates, then wrote `.shawarma/active-z` and appended to the tracked `f2.txt` while the command slept 6 seconds.
- Run 1 (3 sessions): control with no outside writer, and the noign and ign variants. Command: `echo y >> f.txt && touch .shawarma/active-self && touch $SENT && sleep 6`. **`bashEditDiff` was absent (null) in all 3**, control included, although `f.txt` (tracked) was changed (`git status`: ` M f.txt`).
- Run 2 (2 sessions, ign and noign): three separate Bash calls.
  1. `printf … > .shawarma/active-t1`
  2. `echo y >> f.txt`
  3. `echo z >> f.txt && touch $SENT && sleep 6`

  **`bashEditDiff` was absent in every logged result.** One log file was lost to a name collision between the two sessions.

So the control's reading equals the variants'. The question cannot be answered on this engine in `-p` mode.

finding A2-a: on 2.1.337 `-p`, `bashEditDiff` was absent even for the session's own tracked change and its own marker write in its own tree. That is 5 sessions and 8 Bash calls logged, 9 made. s6qg P2 (2.1.329) saw the field present. So the README sentence "it is a Bash call and Claude Code lists the marker among the files the call changed", and Partition row "own Bash changed files", rest only on the fake and on a reading two engine versions old. The live L2–L8 runs in the plan are Skill, typed and Write paths, not Bash. Reproduce with: `/private/tmp/claude-502/s/369727806025/scratchpad/lane-attack/a2run2.sh noign`.

### A3: a subagent's Write of another ticket's marker while armed
Probe A3: `plan new-1` (no such marker yet), then a subagent `Write` of `${WT}/.shawarma/active-wt-1`. Rows become `["other tree: wt-1 · trivial"]`. The session's own later write of `active-new-1` leaves them at `["other tree: wt-1 · trivial"]`.
- This matches the README ("A subagent's writes count as the session's own."). D1 covers only skill calls.
- A reader would likely call it wrong: D1's own reason is "a subagent naming another ticket would switch the row", and this is the same switch by another route. The plan lists it as S6.

finding A3-b (breaks the README): a marker path **outside every tree** sets the ticket. The README says "a Write … whose path is a marker, in any tree"; `markerTicket` checks only the shape `…/.shawarma/active-*`.
- Probe A3b: a subagent `Write` of `/scratch/fx/.shawarma/active-fixture` gives rows `[]`. A later own `Write` of `${WT}/.shawarma/active-wt-1` still gives `[]`: the session is now disarmed on `fixture`.
- Control (no fixture write) gives `["other tree: wt-1 · trivial"]`.
- Test fixtures or evals that write markers in scratch folders hit this.

finding X3 (breaks the README's reading of the fallback): a Bash call that **deletes** a marker counts as writing it. The d.ts at line 30523 says `changedFiles` holds every changed file, deleted ones included.
- Probe: armed after `plan https://x/1`, then `rm` of a stale `active-old-1`, with `changedFiles`/`deletedFiles` naming it. Rows `[]`. The own later `Write` of `active-new-1` still gives `[]`.
- Control (same steps, the deletion not listed) gives `["other tree: new-1 · trivial"]`.

### A4: two Skill calls racing
- `Promise.all([skill 'run a-1', skill 'run b-1'])` gives rows `["other tree: b-1 · trivial"]` and store `{"ticket":"b-1","isArmed":true}`.
- A4b holds back `state.set` the first time. The result is the same, but the hold may not have engaged: `update` may not go through `state.set`.
- "Last" here means the hook whose `setOwn` ran last: dispatch order in the fake. The README's "the last call wins" does not say whether that means issue order or finish order.
- Live parallel Skill calls: NOT RUN (cost; it is unknown whether the engine runs Skill calls concurrently).

### A5: hot reload, by reading only
Live and kit runs: NOT RUN (the test kit exposes no reload: `$.reload` is undefined).
- d.ts:4867 says `$.state` is "data that survives a hot reload".
- `setOwn` awaits `ownNow` before it writes, so a `setOwn` that comes first cannot lose the value in `$.state`. A failed `$.state` read falls back to `NO_OWN`, and then `restore` brings back the stored ticket.
- After a reload, `restoredFor` and `stored` are null. So every reload causes one more `restore`, one prune pass of up to 100 keys and 2 seconds, and one rewrite of the store with the same value.
- Edge: if `$.state` holds `{null, armed}` (from a token over 255) while the store holds an older ticket (an earlier write failed), `restore` replaces the state with the old ticket and its stored `isArmed`.

### A6: tokens holding `/`, `..`, NUL or a newline
- `plan ../../x` and `run a\0b`: the fake's log shows `[]` fs calls naming either token.
- `plan\nx` gives the token `x` (A1).
- The session's own ticket is never drawn or used in a path. Rows and the pane use the tickets of listed markers, passed through `clean()`. Rows `["2 other runs"]`, pane `"No row drawn: 2 other runs\nOther runs: main-1, wt-1"`.
- No finding.

### A7: malformed or foreign value under `ticket:<own id>`
Each entry also seeded under `ticket:other`. Raw readings:

| stored value | rows after restore | rows after own write | own entry after | `ticket:other` |
|---|---|---|---|---|
| `5` | [] | wt-1 row | rewritten `{wt-1,false}` | pruned |
| `{ticket:5,…}` | [] | wt-1 row | rewritten | pruned |
| no `isArmed` | [] | wt-1 row | rewritten | pruned |
| `at:'x'` | [] | wt-1 row | rewritten | pruned |
| `ticket:''` | [] | wt-1 row | rewritten | pruned |
| `{ticket:'h'×1,000,000, isArmed:false, at}` | [] | **[]** | 1,000,000-char ticket kept | **kept** |
| `{ticket:'a/b\n### x', isArmed:false}` | [] | [] | kept | kept |

finding A7-a: `parseOwn` puts no length limit on the stored ticket, so a 1 MB foreign value is restored as the session's ticket. The session is disarmed, so its own marker writes are never taken until its next skill call, and prune keeps the entry for 30 days. This is within `parseOwn`'s "shape" contract, but it bypasses the 255 limit that the README and S5 set for the same value.

### A8: the ticket's marker in tree 51
- 51 trees; `run far-1`; the marker is in the 51st tree. Rows `["1 worktree not scanned"]`; pane `"No row drawn: 1 worktree not scanned"`.
- This confirms the README sentence.
- The more-row does tell the reader that something was not scanned, but nothing links it to the session's own ticket. The pane does not name the ticket.

### A9: cost
- `others: count`, 50 trees, run `mine-1`, one more Bash update:
  - n=2000: `{"fsCalls":51,"reads":1,"ms":23}`
  - n=8000: `{"fsCalls":51,"reads":1,"ms":46}`

  The fs call count is flat and the time grows less than linearly. No growth beyond linear.
- Bash listing 200 or 800 changed marker files: `fsCalls: 5` for both. Rows `[]`, because the first listed name (`c-0`) is taken and it names no marker that exists in the fake.

### A10: /clear between a skill call and its store write
- The id flips from `before` to `after` inside the versioned `store.get` of the write. After the skill call the keys are `["ticket:before"]`. After the next call they are `{"ticket:before":"wt-1","ticket:after":"wt-1"}`.
- So the old id's entry **is** written after the clear, which is harmless. The new id is written only at the next refresh. If none comes before the process exits, the new id has no entry.
- A10b: a `/clear` while the ticket is `{null, armed}` (after a 256-character token) leaves `{"ticket:before":{"ticket":null,"isArmed":true}}` and no `after` entry (the `isBlank` case). That is consistent with D5: there is no ticket to keep.

### A11: resumed `{a, armed}`, first own write of marker b
- Marker a present: rows `["other tree: a · trivial"]`, store `{a, isArmed:false}`.
- Marker a absent: rows `["b · trivial"]`, store `{b, false}`.
- This matches step 3 of the ticket.

### Extra findings
finding X1 (breaks the README): the README says "Once the session's ticket names a marker the mod lists … later writes of other markers do not change the ticket. Only the next skill call does." The sketch checks this only at the moment of the write, and the session stays armed after the skill call.
- Probe X1: `run wt-1` (marker listed; row shown), then `rm` of that marker (the run ended), then an own `Write` of `active-main-9`. Rows `["main-9 · trivial"]`, store `{"ticket":"main-9","isArmed":false}`.
- Control (marker not removed): `["other tree: wt-1 · trivial"]`.
- So the end of a run, followed by any marker write in the same session (a cleanup or the next plan), moves the session to that marker.

finding X2 (edge case): the README says a token over 255 characters means the next own write is taken. That fails when `restore` has not yet run in the process: in the real engine, when the session-start read of the store failed.
- Probe X2: stored `{wt-1, false}`, then `plan <300 chars>`. Rows `["other tree: wt-1 · trivial"]`. A later own write of `main-1` does not change them.
- In the fake there is no `session.start`, so the first `restore` runs after the skill call.

### Spike-guide rules the diff triggers and the plan does not apply
1. **Unrun claims:**
   - `bashEditDiff` being present on 2.1.336/337. The cited reading is from 2.1.329, and my 2.1.337 runs never saw the field (A2).
   - The source row 7 version is wrong (2.1.325 cited; 2.1.329 actual).
   - Parallel Skill calls, hot reload, and a live `/clear` were not run. The plan's L-runs do not cover them.
2. **Blind partition:**
   - The argument rows (T6 ×8) are hand-picked, not drawn from a regex or whitespace enumeration. There are no rows for leading whitespace, tab or newline separators, U+00A0, U+200B, case, tokens of 249–255 characters, or multi-byte tokens.
   - No row for a marker path outside every tree (A3b).
   - No row for a deleted marker in `changedFiles` (X3).
   - No row for a listed ticket whose marker later goes (X1).
   - No row for a well-shaped huge or odd stored ticket (A7).
   - No sequence of length 3 or more for the persisted entry with an interrupt (skill, then `/clear`, then write; A10).
   - `changedFiles` has only one-item rows: no many-item row, no row at the engine's 200 cap.
3. **Weak oracle:**
   - "A marker another session writes is never taken" (a class word) is graded by T10. T10 runs on the fake, which by construction never lists another process's write in `changedFiles`. The oracle shares the environment it grades: a finding, not run.
   - "later writes of other markers do not change the ticket" is graded by T17 only while the marker stays listed (X1).
4. **Blind dataset:** in T10 the wrong fix "take every marker in `changedFiles`" also passes, because the fake's result carries no `bashDiff` for `mark`. T10 has no power over the README sentence.
5. **Unfollowed state:**
   - A foreign 1 MB entry is restored and kept (A7).
   - The `{null, armed}` entry left under the old id after `/clear` (A10b) is not followed.
   - The rewrite and the extra prune after a hot reload are not followed (A5).
   - The second-pass check (a store write repeated with an unchanged ticket) holds only through T27.

### Expected values in T1–T48 not independent of the sketch
- **T20 and T21:** the exact pane strings (`'**main-1** · trivial\n\nOther runs: main-2, wt-1\n\nTrivial run: no brief.'` and `'No row drawn: 2 other runs\nOther runs: wt-1, wt-2'`). The `, ` separator and the line layout are not stated in the README, so they look copied from the sketch's output.
- **T22:** `'Other runs: x ### Fake'` is computed by `clean()`, the code under test. The README states only "drawn as spaces".
- **T27 and T48:** the stored shape `{ticket, isArmed, at}` and `isArmed: true` come from the sketch's contract (§3). No README text or ruling names `isArmed`. Q3 says the store keeps only `{ticket, at}`, and that ruling differs from the shape tested.
- **T45:** calls `model.othersOf`, which is fine because its expected values are literals.
- **T46:** the bound 6 comes from the README, which is independent. The plan's observed lists are not asserted.

### Ticket items with no test, no README text and no stated reason
- "What it may remove … skills-5w5c follow-ups": the plan deletes the 5w5c tests (plan.md:121), but no ruling, follow-up or reason covers the 5w5c follow-up beans. Only blde, s475, 7y7p, 79iv and cq6n are listed for closing.
- Q3 ruling "the store keeps only {ticket, at} per session": the sketch stores `{ticket, isArmed, at}`. The plan's §3 states this, but no ruling or reason covers the added field.
- Problem, "about 30 sessions" scale: no test with many sessions' entries in the new `ticket:` form, beyond the prune tests (T35, and U4 for the start key).
- Spike first, Q3 (fork): covered by T30 and README text. No gap.
- Scope "marketplace.json with the version": present in the diff (0.4.0). No gap.

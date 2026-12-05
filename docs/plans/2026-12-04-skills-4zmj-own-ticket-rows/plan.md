# skills-4zmj — a session shows its own ticket, not every run in the worktrees it claims

Ticket `skills-4zmj` (no siblings folded) · authority: the owner's rulings Q1 to Q3 and D1 to D6 in [decisions.md](decisions.md), 2026-12-04 ("Go with reco"), on the ticket's own design, after the spike of its three questions ([spike.md](spike.md)); the rulings Q4 and D7 to D9 after the attack lane ("Go with reco") · planned 2026-12-04 (claude-opus-5-5; skill 0.11.1) at base `b2ac905 chore(shawarma-companion): 0.3.8 and changelog (skills-15ej)` · proposed branch `feat/4zmj-own-ticket` in `.worktrees/4zmj`, cut from `origin/main` after a fetch; PR + squash. No other companion stream is running (orchestrator, 2026-12-04). Lessons read: none in the tagged `- Lesson (<tag>)` format (`grep -n '^- Lesson (' docs/plans/lessons.md` prints nothing, exit 1). The untagged lessons in that file were read: skills-v2tm containment through links `no: the change adds no path check`; skills-v2tm oracle from the contract's words `matches §4` (T-tests expect hand-written row literals); skills-v2tm mutants per round `matches §7` (18 mutants on the sketch's own lines, each caught); skills-bnbu a stated wait counts every bounded call `matches §2` (the README's "at most six things" is pinned by T46, observed 4 and 5); skills-bnbu probe a docs word `matches §7` (A2 probes "never taken"; it found the Bash field absent, Q4); skills-cm2l enumerate every catch `no: the catches added are on the store write only, each read in T33, T34, T47`; skills-cm2l put the comments a change makes false into the sketch `matches §2` (README, doc comments, the changelog); skills-cm2l rule the version at the gate `no: D6 ruled 0.4.0 and no other companion stream is open`; skills-lhwh trivial note `no: briefed`; skills-lhwh `--base` to check_pr `matches §5`; skills-4eqz re-probe an old matcher `no: no matcher reused`; skills-4eqz cut the run branch from the remote base `matches` the header; skills-cb5t check_pr's decisions check at the plan ending `matches §5`; skills-cb5t write the run note before the last readings `matches §5`; skills-cb5t P12 result cell `matches §5`; skills-cb5t loops under bash `matches §7` (mutant runner is Python); skills-oz54 re-run the enumeration at W0 `matches §5`; skills-oz54 decide a clean-up from the operation's own result `matches §2` (the store write decides from its own `isSet`); skills-oz54 a "pre-existing" claim quotes a reading `matches §2` S-rows; skills-oz54 decisions line per §9 default `matches §9`; skills-oz54 run the repo's check_pr `matches §5`; skills-ob78 time a number from the docs `no: no new timed number`; skills-ob78 last plans-folder commit before the gate `matches §5`; skills-ob78 NODE_TEST_CONTEXT `no: no nested node test`; skills-gdwc spike every cell `no: no row ruling`; skills-gdwc stop a mutant run when a patch does not apply `matches §7` (the runner asserts each pattern occurs once); skills-gdwc a version bump lists every pinning file `matches §3` (`plugin.json`, `.claude-plugin/marketplace.json`; `grep -rln '0\.3\.8\|"0\.4\.0"' --include='*.json' --include='*.mjs' .` lists only those two); skills-zugg check the ticket's impact against the tool `matches §2` (spike Q1–Q3 executed on the engine).

## 1. What (the defect or goal, measured)

A session's band fills with other sessions' runs. On a machine with about 30 sessions the owner saw 7 rows, all `other tree:`, plus `9 runs in other worktrees`, and none was the session's own run (ticket, Problem).

`mods/shawarma-companion/hooks/register.tsx` at the base chooses rows by worktree. `claim` (:228–297) claims the trees of the working directory and the project root (:239–245), so every session started in the main checkout shows every marker written there. It also claims the tree of any marker new in a listing whose time falls in one of the session's writing-call spans (:263–269); a span stays open while the call runs (:783–800), so a long subagent call claims other sessions' markers. Claims only grow and are saved in the store (:279–295).

Measured on the base, with this brief's tests in (§4): `T9` (another session's marker in the session's own tree) reads `Expected: []`, `Received: ["other-1 · trivial", …]`; `T10` (a marker another tree gets during this session's Bash call) reads `Received: ["other tree: wt-7 · trivial"]`; 108 of 361 tests fail on the base modules.

## 2. The design

The whole change is a patch beside this brief: [sketch/sketch.patch](sketch/sketch.patch), against `origin/main` (`b2ac905`), paths from the repo root: `.claude-plugin/marketplace.json`, and in `mods/shawarma-companion/`: `.claude-plugin/plugin.json`, `CHANGELOG.md`, `README.md`, `hooks/model.ts`, `hooks/register.tsx`, `tests/band.test.tsx`, `types/index.d.ts` (8 files, `git diff --shortstat origin/main HEAD` on the sketch at `e55e197`: 652 insertions, 877 deletions). `EXECUTED (inputs: the Partition rows below; `claude plugin test mods/shawarma-companion` on the sketch → `361 pass` / `0 fail` / `Ran 361 tests across 1 file.`; validate `✔ Validation passed`; tsc exit 0; mutants M1–M18; live headless runs L1–L8 on `4cd2950`, M3/M5/M6 on `e55e197`)`. Copy it as it is; §3 freezes its shapes.

- **2a The session's ticket** (`model.ts` `Own`, `register.tsx` `own`, `ownAtom`, `ownNow`, `setOwn`). `{ ticket: string | null; isArmed: boolean }`, `NO_OWN = { ticket: null, isArmed: true }`. Kept in the module (a `/clear` keeps the process, D5), in `$.state` key `own` (a hot reload keeps it), and in the store.
- **2b A skill call sets it** (`onSkill`, `skillTicket`, D1–D3). `command.run` (any command; typed) and `tool.call` on `Skill` (main session only: `agentId` undefined). `skillTicket(skill, args)`: the skill is `shawarma` or ends `:shawarma`; `args` match `/^(?:plan|run)\s+(\S+)/` (D9: no leading space); the capture is the ticket; else null and nothing changes. A ticket for which `fitsName` is false (`active-<ticket>` over `MAX_NAME_BYTES = 255` UTF-8 bytes) is kept as `null` (it cannot name a marker file; D9). The call sets `{ ticket, isArmed: true }`, then refreshes.
- **2c The session's own marker writes** (`tool.call` on Write, Edit, NotebookEdit, Bash; Q2). A file tool's path (relative paths against the cwd read before the call), and a Bash result's `bashEditDiff.changedFiles`, each folded with `resolvePath`; `markerTicket(path)` keeps those named `<…>/.shawarma/active-<ticket>`. A result with `isError: true` wrote nothing. The tickets go to `refresh(…, wrote)` in order.
- **2d `settle`** (one per refresh and per 15 s check). Reads the session id; restores once per id (2e); while armed: when the ticket's marker is listed, the ticket stays and `isArmed` becomes false; else the first ticket in `wrote` whose marker is listed is taken and `isArmed` becomes false; else nothing changes (D7). Then the store write (2f).
- **2e `restore`** reads `ticket:<id>`; takes it, armed, only when the process has no ticket and no skill call, write or restore set one in this process (`isOwnSet`; D8); then `prune`. A failed read leaves `restoredFor` unset: no write for that id until a read succeeds.
- **2f Store write.** Only when the id was restored, the ticket or the id changed, and the session is not blank (no ticket, nothing stored for this id yet). `$.store.get(key, { isVersioned: true })` then `$.store.set(key, { ticket, at }, { ifVersion })` (Q3, D8), raced together against `RUN_MS`; `isSet` false or a give-up leaves `stored = null`, so the next refresh writes again.
- **2g `prune`** examines `ticket:` and `claims:` keys (0.3.x entries), each parsed by its own parser; unchanged otherwise (100 keys, one 2 s deadline, `pruneStart`).
- **2h `pick`** (Q1). `mine` = markers whose ticket is the session's; `rest` = the others. `hidden`: draw `mine`; `count`: draw `mine`, count `rest`; `full`: draw `mine` then `rest`, each `order`ed (current tree first, newest, ticket). At most `MAX_ROWS` drawn.
- **2i Wording.** `moreText`: `1 other run` / `<n> other runs` (other runs can be in the session's own tree). Pane: `Other runs:` for the old `In other worktrees:`. Setting `others` in `plugin.json` (`type: string`, `options: [hidden, count, full]`, default `hidden`); `othersOf` reads any other value as `hidden`.
- **2j Removed** (Q3): `claim`, `claimsAtom`, `lastClaims`, `storedFor`, `storedCount`, `isStoreUncertain`, `folders`, `turnFolders`, `windows`, `turnWindows`, `openWindows`, `lastSeen`, `folderReals`, `remember`, `MAX_FOLDERS`, `MAX_TURN`, `MAX_WINDOWS`, `WINDOW_SLACK_MS`, `MAX_RESOLVE`; `scanned` no longer orders by claims; `refresh` no longer returns `isPlaced`; the turn end no longer clears per-turn lists.
- **2k Docs.** README "Which runs a session shows" rewritten; the more-row, the update triggers, the pane lines and the Settings table follow; CHANGELOG `[0.4.0]`; `plugin.json` and `.claude-plugin/marketplace.json` at `0.4.0` (D6).

Rejected options: session id in the marker (skills-mvfd: changes skill text, on hold until the skills-9ft8 retro); keeping worktree claims as a fallback (Q3 B); a time window for the fallback (Q2 B). See decisions.md.

**Sources** (plan step 1) — the outside things the change calls: the engine's `command.run`, `tool.call` (Skill, Write, Edit, NotebookEdit, Bash), `$.store` (versioned get, conditional set, keys), `$.state`, `$.session.id`, the `userConfig` string option. Listed with `grep -n "\$\.\(store\|state\|session\)\.\|on('" hooks/register.tsx` on the sketch.

| sentence (§ · label) | source (URL or `path:line@version`) | verbatim quote | attack-lane re-read (verified · paraphrased · not found) |
|---|---|---|---|
| §2 2b · a typed command reaches `command.run` with its args | `claude-code.d.ts:2464@2.1.336` and spike Q1 (executed) | "export type CommandRunInput = { … command: string; … args: string;" | verified |
| §2 2b · the Skill tool's input names skill and args | `claude-code.d.ts:26472@2.1.336` and spike Q2 (executed) | "Skill: { … skill: string … args?: string }" | verified |
| §2 2a · `/clear` gives a new id and no `session.start` | `claude-code.d.ts:17157@2.1.336` | "`clear` is how a hook sees a `/clear`: the conversation ends, the process goes on under a new session id, and no `session.start` fires for it." | verified (starts on 17157; cite fixed) |
| §2 2e · the store is one file per plugin, shared by sessions | `claude-code.d.ts:4820@2.1.336` | "A JSON file of the plugin's own under the user's Claude Code configuration directory, which sessions share." | verified |
| §2 2f · versioned read and conditional write | `claude-code.d.ts:4827,4844@2.1.336` | "with `{ isVersioned: true }`, `{ value, version }` (0 when unset)"; "With `{ ifVersion }` it writes only while the key stands at that version (0: only while unset) and answers `{ isSet, version }`." | paraphrased: lines were 4827 and 4844; cite fixed |
| §2 2i · a string option list is a picker; an outside value is unset | `plugin-authoring/reference.md:132@2.1.336` | "A `string` field that lists `options` … is a picker over exactly those values there, and a stored value outside them counts as unset." | verified |
| §2 2c · Bash changed files cover only the cwd's working tree | skills-s6qg brief S3, probe P3 (executed on 2.1.329, writes from the main checkout into a linked worktree) | "Bash's changed-files list is empty for writes outside the cwd's working tree (P3)" | paraphrased: version was 2.1.329 and P3 tested a linked worktree only; row fixed. On 2.1.337 the field was absent for every Bash call (A2, Q4) |
| §2 2b · a fork gets a new id and no parent id | spike Q3 (executed, 2.1.336) | fork `15bf96c6…` ≠ parent `cc712bc4…`; `SessionStartInput` is `{cwd, surface, isInteractive}` | verified |

**Partition** (spike q2) — per changed line. Factors: how the call arrives (typed, Skill tool main, Skill tool subagent), the args shape, the `others` setting, the store's state, the session's history (fresh, `/clear`, resume, fork, hot reload), where the ticket's marker is (current tree, another, two trees, none, past the cap), how a marker write arrives (Write absolute/relative, Edit, NotebookEdit, Bash changed files well-formed / malformed / with `..`, a failed write, another session's write).

| kind | who writes it / how it reaches the line | executed case | reading |
|---|---|---|---|
| typed `/strandic:shawarma plan <t>` | the person or an orchestrator, `command.run` | T1; live L5 (`/sk2:shawarma plan skills-probe1` → own `{skills-probe1, armed}`); live M5 on `e55e197` (`plan skills-probe2` → `{skills-probe2, armed}`) | row of `t` only |
| typed with a bare name `shawarma` | a user-level skill | T3 | counts |
| Skill tool `run <t>`, main | the model, `tool.call` | T2; live L2 (own `{other-1}`) | row of `t` only |
| Skill tool, subagent | a lane or workflow agent | T4 | ignored (D1) |
| args naming no ticket | `retro`, `run`, `''`, `plan`, `review t`, `'  '`, `retro then plan t`, `--plan t`, `' plan t'`, `'\nplan t'`, `'Plan t'`, `'plant'` | T6 ×12; lane A1 (26 inputs) | unchanged |
| another skill or command | `strandic:shawarma-companion`, `shawarmas`, `other:plan`, `shawarma-x` | T7 ×4 | ignored |
| token too long for a 255-byte file name | a pasted text; 249 ASCII, 125 `é`, 63 emoji | T48, T54 | kept `null`, armed |
| last call wins | two calls in turn | T5 | switches |
| marker removed | the run's end | T8 | band empty; pane `no longer active` |
| another session's marker, own tree | rule 1 of the ticket | T9 | hidden |
| another session's marker during own Bash call | rule 2 of the ticket | T10 | not taken |
| own Write absolute / relative / failed | the model | T14, T16, T18; live L6 (relative Write of `new-7` → own `{new-7, disarmed}`) | taken / taken / not |
| own Edit | the model | T30 | taken |
| own Bash changed files: well-formed, `..`//, 6 malformed shapes, 200 files | the engine's result (fake only; absent live on 2.1.337, A2) | T11, T12, T13 ×6, T56 | taken / folded / none / taken |
| a write of a non-marker path | `.shawarma/notes`, `active-x` outside `.shawarma`, `active-` | T15 | none |
| armed, token names no marker | a URL as argument | T16 | first own write taken |
| armed, token names a listed marker | `run <t>`, then a write of another marker | T17 | unchanged |
| armed, fresh plan | marker written after the call | T18; live M6 on `e55e197` (Write of `new-8` → `{new-8, disarmed}`) | that marker; later writes do not move it |
| armed, marker outside every scanned tree | a fixture in a scratch folder | T49 | not taken |
| armed, a Bash call deleting a marker | a clean-up | T50 | not taken |
| ticket's marker listed, then gone, then another marker written | the run's end, then the next plan | T51 | unchanged |
| armed, failed Edit of another session's listed marker | the model | T57 | not taken |
| skill call before the first store read | a failed start read | T52 | the call wins |
| stored ticket too long for a marker name | a foreign store | T53 | ignored |
| resumed, the stored ticket's marker gone | `--resume` after the run ended | T55 | first own listed write taken |
| the ticket's marker in two trees | a leftover | T19 | both, current first (D4) |
| others count / full / unset / unknown value | setting | T20–T24, T26, T42, T45 | as 2h; unset → hidden |
| no ticket, hidden | a session that never used the skill | T25 | nothing drawn, no 15 s check |
| store: first write, unchanged write | settle | T27 | written once |
| store: blank session | settle | T28, Q6-9 | nothing written |
| store: resume | `--resume` | T29; live L3/L8 (new process reads `skills-probe1` back); live M3 on `e55e197` (`--resume` of M5 → `{skills-probe2, armed}`) | drawn at once |
| store: fork | `--fork-session` | T30 | blank until own write |
| `/clear`, state wiped | `/clear` | T31, T32 | kept, saved under the new id |
| store: failed read, failing store, late write | the store | T33, T34, T47; live L7/L8 (`{"isSet":true,…}` ×3) | not overwritten / rows drawn / late write refused |
| store: odd `keys()` answers | the store | Q6-6 ×3 | entry still written |
| prune: old, young, malformed, ahead, both prefixes | other sessions | T35, S30-like U-tests | deleted / kept |
| current tree: links, subagent cwd, cd, cwd in no tree, NFC/NFD | the engine | T36–T40, Q6-10 | unchanged from base |
| session calls per update | the engine | T46 (observed `cwd,cwd,id,usage` main; `cwd,root,root,id,usage` subagent) | ≤ 6 |
| args regex cost | any argument text | cost probe (linear: 4× input → 3.9–4.1× CPU, 16 M chars 52 ms) | linear |
| marker past the 50-tree cap | 51+ worktrees | lane A8 (51 trees, `run far-1`) | `["1 worktree not scanned"]`; pane `No row drawn: 1 worktree not scanned` (S2) |
| Bash changed files listing another process's write | the engine | lane A2 (5 `-p` sessions, 8 Bash calls, 2.1.337) and a planner rerun (1 interactive pty session, 1 call) | cannot run: no `bashEditDiff` on any Bash result, own writes included (Q4) |

**Attack readings** (one per §7 line; the lane's report: [reports/attack/report.md](reports/attack/report.md), engine 2.1.337):

- A1: 26 inputs; agrees with D2 except `'\nplan x'` → `x` (leading whitespace) and a 249–255-character token kept. `own`; fixed: no leading space, the cap in bytes (D9); T6 ×4 added, T54. Tab or U+00A0 between `plan` and the token still separate (`\s+`), which D2 allows.
- A2: cannot run: `bashEditDiff` was absent on every Bash result in 2.1.337, the session's own tracked change included; the planner's interactive rerun read the same (result keys `stdout, stderr, interrupted, isImage, noOutputExpected`). `listed` as Q4.
- A3: a subagent's Write of another listed marker while armed is taken (S6, as the README says). `listed`. A3-b: a marker path outside every tree was taken. `own`; fixed (D7), T49.
- A4: two racing Skill calls: the one whose hook finishes last wins; store `{b-1}`. `listed` (S7).
- A5: by reading: no loss; one more restore, prune and identical rewrite per reload. `listed` (S9).
- A6: no fs call names the token; the pane cleans tickets. No finding.
- A7: a 1,000,000-character stored ticket was restored and kept. `own`; fixed: `parseOwn` refuses a ticket no marker can name (D9), T53, T35 seed.
- A8: `["1 worktree not scanned"]`, as the README says; the pane does not name the ticket (S2).
- A9: 2,000 and 8,000 markers: 51 fs calls each, 23 and 46 ms; 200 and 800 changed files: 5 fs calls. Linear. No finding.
- A10: the old id's entry is still written after `/clear`; the new id is written at the next refresh. `listed` (S8).
- A11: as ticket step 3. No finding.
- Extra, X1: a run's end let the next marker write move the ticket. `own`; fixed (D7), T51. X2: a late restore overrode a newer skill call. `own`; fixed (D8), T52. X3: a Bash call that deleted a marker took it. `own`; fixed (D7), T50.
- Weak-oracle notes: T10 runs on a fake that never lists another process's write; with D7 only a listed marker is taken, and live Bash lists none (Q4). T20, T21, T22 pin the pane's layout as the sketch draws it (no README text), kept as the contract of §3. The store shape now follows Q3 (`{ticket, at}`, D8).

**What the planner saw**

- S1 (Q2 residue, ruled; widened by A2, Q4). A Bash call that writes a marker into another worktree is not seen (s6qg P3). On 2.1.337 no Bash call reported its changed files at all, so a session whose skill call names no marker and that writes its marker by Bash shows nothing until its next skill call or a Write. The README says so and points to the Write tool.
- S2. A ticket's marker in a tree past the 50-tree scan cap is not found. The cap is the base's (Q6 of v2tm); 0.3.8 scanned claimed trees first, so a claimed tree past the cap was still read (old test Q6-8, deleted). Now the own tree is first and the rest in git's order. The more-row still says `<k> worktrees not scanned`. Proposed follow-up: look up `active-<ticket>` by stat in trees past the cap (new ticket, §5 follow-ups).
- S3. Test U4's middle count moves from 16 to 6 expired entries left: a session with no ticket writes no entry, so the prune's start key (`pruneStart(id, keys.length)`) differs. The test's property (all expired entries gone after three ids; the hung one kept) holds.
- S4 (found by the spike, fixed in the sketch). An unconditional store write that gives up and lands after a newer write would leave the older ticket for a resumed session (wrong output, plan step 3 c). The sketch writes conditionally (2f); T47 reads `main-1` after the late write, and mutant M13 (unconditional) reads `wt-1`.
- S5 (found by the cost probe, fixed). A huge token would be stored and refused by the 4 MiB store, so every update would retry. The sketch keeps `null` for a ticket no marker can name, and ignores such a stored entry (T48, T53; M14, M16 red).
- S6. A session that writes a marker of another ticket from a subagent while armed takes it (2c counts subagent writes; D1 covers only skill calls). The README says "A subagent's writes count as the session's own."
- S7 (A4). Two Skill calls at once: the one whose hook finishes last wins, not the one issued last. Unexecuted live (it is unknown whether the engine runs Skill calls at once).
- S8 (A10). After `/clear` the old id's entry is still written once; the new id is written at the next refresh. A process that exits before one leaves no entry for the new id.
- S9 (A5). A hot reload resets the module's `restoredFor` and `stored`: one more restore, prune pass and identical store write. Read from code, not run (the test kit has no reload).

## 3. Contract (frozen)

| file | owner | change |
|---|---|---|
| `mods/shawarma-companion/hooks/model.ts` | implementer | adds `Own`, `NO_OWN`, `Others`, `othersOf`, `ownKey(id) = 'ticket:' + id`, `MAX_NAME_BYTES = 255`, `fitsName(ticket)` (`active-<ticket>` in UTF-8 bytes ≤ 255), `parseOwn` (ticket `null` or a non-empty string that `fitsName`, finite `at`, else null; returns `{ ticket, at }`), `skillTicket` (2b), `markerTicket` (2c); `moreText` wording (2i); `Claimed`, `parseClaimed`, `CLAIM_TTL_MS` kept for prune |
| `mods/shawarma-companion/hooks/register.tsx` | implementer | 2a–2j as the sketch: `isOwnSet`; `settle`, `restore`, `prune`, `pick`, `onSkill`, the `tool.call`, `turn.complete` and new `command.run` hooks; removals of 2j |
| `mods/shawarma-companion/types/index.d.ts` | implementer | `PluginState` key `claims` → `own: { ticket: string \| null; isArmed: boolean }` |
| `mods/shawarma-companion/.claude-plugin/plugin.json` | implementer | `version` 0.4.0; `userConfig.others` (2i) |
| `.claude-plugin/marketplace.json` | implementer | the companion entry's `version` 0.4.0 |
| `mods/shawarma-companion/README.md`, `CHANGELOG.md` | implementer | 2k, as the sketch |
| `mods/shawarma-companion/tests/band.test.tsx` | implementer | §4 |

Store entry: key `ticket:<sessionId>`, value `{ ticket: string | null, at: number }` (Q3, D8). Error surface: a store or session call that rejects or gives up after `RUN_MS` → logged to the debug log → the update goes on with what it has; the next refresh writes again. Nothing new reaches the person (A7, A10).

## 4. Tests

All in `mods/shawarma-companion/tests/band.test.tsx`. Synthetic engine answers only. Run: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test mods/shawarma-companion` (the shell's `claude` is a function that refuses; use the binary).

Harness changes: `world()` no longer seeds `claims:<id>` and has no `claimed` option; `ON` adds `others: 'full'` (the old tests read every marker, as the old seed let them); the fake store keeps a version per key, answers a versioned read `{ value, version }` and refuses a conditional write at a moved version; the fake answers `command.run` beneath the mod.

New block `skills-4zmj: the session shows its own ticket`, T1–T57 (T6 ×12, T7 ×4, T13 ×6, T46 ×2), as in the sketch. *red* on the tests commit: every T except T39, T41, T42, T43, T46 ×2 (*guards*, green before and after). Executed assertions, from the sketch file, for example: T1 `expect(await rows($)).toEqual(['other tree: wt-1 · trivial'])` (base: `["main-1 · trivial", "1 run in another worktree"]`); T9 `toEqual([])` then `toEqual(['mine-1 · trivial'])`; T47 `expect((store.get(`ticket:${SESSION}`) as any)?.ticket).toBe('main-1')` after the late write lands.

**Existing tests that change** (plan step 2):

| test | why it breaks | new expectation | reading on the tests-commit tree (executed) |
|---|---|---|---|
| block `s6qg session-scoped rows` S1–S44 | claims removed (Q3) | deleted; the still-valid properties moved to T: S9 → T13, S10 → T27, S11/S29 → T29, S12 → T31, S13/S39 → T35, S14 → T34, S16 → T26, S19 → T41, S20 → T42, S21 → T32, S24 → T33, S27 → T38, S28 → T12, S31 → T20, S33/S41 → T36, S37 → T37, S38 → T22, S44 → T43, S3 → T39, S5 → T40; the rest test claims only | not present |
| block `skills-5w5c` (V1–V5) | call spans removed (Q3) | deleted | not present |
| Q6-3, Q6-4, Q6-8, Q7-2 | claims and their store writes | deleted | not present |
| oz54 V18, V19, V20 | per-turn folders and spans | deleted | not present |
| Q6-6 ×3 | read `claims:<id>` | a Skill call first; reads `ticket:<id>`.ticket `main-1` | red (base writes no `ticket:`) |
| Q6-10 | expected the unclaimed tree folded | `others: full` (from `ON`): `other tree: u-1 · trivial` | red |
| U4 | middle count depends on the key count (S3) | `seen: [50, 6, 0]` | red (base: `[50, 16, 0]`) |
| C4 | wording | `{ ...ON, others: 'count' }`; `1 other run` | red |
| every test using `{ claimed: … }` | option removed | argument dropped | per the red set below |

Predicted red set on the tests commit (base modules, final tests; run on `.worktrees/4zmj-spike` with `git checkout origin/main -- mods/shawarma-companion/{hooks,types,.claude-plugin}`): **`253 pass` / `108 fail` / `Ran 361 tests`**: 71 in the new block (all T but the guards above), and 37 older tests that read markers this session did not write, now through `others: 'full'`, which the base ignores — v2tm per-ticket markers 14, Q6 cost bounds 5, run review (Q6) 4, lane 3a round 3 3, cm2l 2, lane 3a round 2 2, oz54 2 (V10, V16), and one each in lane 3a fixes, Q5 liveness, review round 5 (N25), v2tm amendments (D11), skills-bnbu (U4). Guards green.

## 5. Accept gate

- suite, lint and review per run steps 3–4. Lint: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin validate mods/shawarma-companion` (sketch: `✔ Validation passed`) and `~/.npm-global/bin/tsc -p <tsconfig>` (tsc 6.0.3) on a copy outside the repo that extends the mod's tsconfig and whose `files` names `plugin-authoring/types/claude-code.d.ts@2.1.336` and the mod's `hooks/register.tsx`, `hooks/model.ts`, `types/index.d.ts` (sketch: exit 0, no output; a wrong field `mine.tickt.length`: `error TS18048`). Pass `--base origin/main` to check_pr, and run the repo's `skills/shawarma/check_pr.py` beside the installed one. The last plans-folder commit, the ticket's run note included, comes before the gate readings.
- live-data run: `DRY-RUN ON STAND-IN` — the sketch mod in headless `claude -p` sessions with a stand-in skill `sk2:shawarma`, from a scratch repository holding two markers (observations, recorded in the PR's Verification): L5 typed `plan skills-probe1` → own `{skills-probe1, armed}`, found `[other-1, skills-probe1]`; L6 a relative Write of `.shawarma/active-new-7` with no skill call → own `{new-7, disarmed}`; L3/L8 `--resume` → the stored ticket in a new process; L7/L8 conditional writes `{"isSet":true,…}` ×3 (L1–L8 on `4cd2950`); on `e55e197`: M5 typed `plan skills-probe2` → `{skills-probe2, armed}`, M6 Write of `new-8` → `{new-8, disarmed}`, M3 `--resume` of M5 → `{skills-probe2, armed}`. The band is not drawn in `-p`; rows are read from the unit tests.
- **R1** mod suite: `CLAUDE_CONFIG_DIR=$HOME/.claude-personal /Users/jonathan/.local/bin/claude plugin test mods/shawarma-companion`, reading the `N pass`, `M fail` and `Ran N tests` lines, `<graded>/<expected>` = ran / 361. Dataset: the synthetic tests of `tests/band.test.tsx`, read in aggregate; the block `skills-4zmj` binds. Settle: read once on the final commit; a failure outside the skills-4zmj block is read twice more, and PASS needs two of three with `failed: 0`. PASS: `failed: 0` (the `0 fail` line) and ran ≥ 361. Dry-run reading with the fix patched in (`.worktrees/4zmj-spike` at `e55e197`): `361 pass` / `0 fail` / `Ran 361 tests across 1 file.` (twice). FAIL reading on the nearest wrong fix (mutant M2: a listed ticket does not stop the watch): `358 pass` / `2 fail` (T17, T51); on the base modules: `253 pass` / `108 fail`. Cannot run: a missing folder reads `claude plugin test: /nonexistent-dir: no such plugin folder`, no `pass` line — which differs from PASS.
- **R2** version pins: `node --test scripts/test/marketplace.test.mjs`, reading `ℹ tests`, `ℹ pass`, `ℹ fail`, `<graded>/<expected>` = tests / 2. Dataset: `.claude-plugin/marketplace.json` against each mod's `plugin.json`, one case per test. Settle: read once. PASS: `ℹ fail 0` and tests ≥ 2. Dry-run reading on the sketch: `ℹ tests 2` / `ℹ pass 2` / `ℹ fail 0`. FAIL reading on the nearest wrong fix (marketplace entry left at `0.3.8`): `ℹ tests 2` / `ℹ pass 1` / `ℹ fail 1`. Cannot run: a missing file reads `Could not find 'scripts/test/nope.test.mjs'`, no `ℹ pass` line.
- orchestrator follow-ups: close skills-blde, skills-s475, skills-7y7p, skills-79iv and skills-cq6n as no longer applicable at merge (Q3); re-read the skills-5w5c follow-ups against the new code; propose a ticket for S2 (a ticket's marker past the 50-tree cap); per Q4, a ticket to find out when the engine reports Bash changed files to a mod.

## 6. Worst impact

A session shows nothing for its own run (its marker unseen: written by Bash after a call naming no marker, Q4, or past the 50-tree cap), or a stale ticket after a resume; no file outside the mod's store is written, and no row shows another session's run unless `others` says so. ⇒ adversarial lane.

## 7. Lanes

| lane | files | done when |
|---|---|---|
| 3a adversarial | read-only, scratch dir | §6's worst impact and §3's error surface, by attacks of the lane's own design · the `NOT RUN` lines A2, A8, a planner re-run included · the hostile corpus · the `enumerate:` rows not pinned as §4 tests A1, only where the implementation differs from §2's executed sketch (the orchestrator pastes the diff); executed, each finding with a reproduction and marked `listed` or `own` |
| 3b code review | read-only, scratch dir | the `mutant:` rows below · invariants and this brief · claims check on prose · §3's error surface, by attacks of its own |

Attack lines (the plan-time lane ran them; readings in §2):

- `A1 enumerate: skill arguments '', ' ', 'plan', 'run', 'plan x', 'run x y', 'Plan x', 'PLAN x', 'plan\tx', 'plan\nx', '\nplan x', 'retro', 'retro plan x', '--plan x', 'plan  x', 'plan x y', 'plan ​x', 'run W3', a 255- and a 256-character token (decisions D2, README) → oracle D2's text read by the lane, independent of the regex`
- `A2 the README's "never taken": a Bash call's changed files during which another process writes a marker in the same tree, .shawarma ignored and not → oracle the engine's own Bash result in a live session`
- `A3 a subagent's Write of another ticket's marker while armed → oracle README "A subagent's writes count as the session's own." and D1`
- `A4 two Skill calls racing → oracle README "The last call wins" and the store entry after both`
- `A5 a hot reload between setOwn and the first ownNow read → oracle the d.ts doc of $.state across reloads`
- `A6 a token holding /, .., NUL or a newline → oracle the fake's fs log (no call names the token) and clean() on the pane`
- `A7 a malformed or foreign value under ticket:<own id> → oracle parseOwn's doc comment, followed through restore, the next write and prune`
- `A8 the ticket's marker past the 50-tree cap → oracle README "A ticket's marker in a tree past the 50th is not found."`
- `A9 others count with 2,000 markers; a Bash result of 200 marker paths → oracle the fake's fs-call count at n and 4n`
- `A10 /clear between a skill call and its store write → oracle D5 and T31`
- `A11 a resumed armed entry {a}, marker a listed, first own write b → oracle ticket step 3`

Mutants for 3b (each patched into the sketch by `scratchpad mut/run.py`, which asserts each pattern occurs once, `claude plugin test` on the final §4 file; outputs in the planner's scratch `mut/<name>.txt`):

- `mutant: const isSet = await onSkill( (subagent counts) → T4 (mut/M1-subagent-skill.txt)`
- `mutant: a listed ticket does not stop the watch → T17, T51 (mut/M2-no-listed-stop.txt)`
- `mutant: failed write taken → T57 (mut/M3-failed-write-taken.txt)`
- `mutant: hidden shows every marker → 59 red, T1… C4 (mut/M4-hidden-shows-all.txt)`
- `mutant: skill name includes 'shawarma' → T7 ×3 (mut/M5-skill-name-includes.txt)`
- `mutant: blank session stored → T28, Q6-9, U1 ×2, U2, U4, U7 (mut/M6-blank-stored.txt)`
- `mutant: the stored ticket overrides a skill call → T52 (mut/M7-store-overrides-call.txt)`
- `mutant: prune reads claims: only → T35 (mut/M8-prune-claims-only.txt)`
- `mutant: old wording → T20, T21, T26, C4 (mut/M9-old-wording.txt)`
- `mutant: unset others reads full → T45 (mut/M10-default-full.txt)`
- `mutant: never disarmed → T51 (mut/M11-armed-never-cleared.txt)`
- `mutant: (plan|run) anywhere in the args → T6 ×4 (mut/M12-args-anywhere.txt)`
- `mutant: unconditional store write → T47 (mut/M13-unconditional-write.txt)`
- `mutant: no name-length cap on the argument → T48 (mut/M14-no-ticket-cap.txt)`
- `mutant: an unlisted written marker taken → T49, T50 (mut/M15-unlisted-write-taken.txt)`
- `mutant: no cap on a stored ticket → T35 (mut/M16-stored-no-cap.txt)`
- `mutant: leading whitespace accepted → T6 ×2 (mut/M17-leading-space-ok.txt)`
- `mutant: a resumed ticket disarmed → T55 (mut/M18-resume-disarmed.txt)`

## 8. Out of scope

Skill text (on hold until the skills-9ft8 retro); the session id in the marker (skills-mvfd); finding a ticket's marker past the 50-tree cap (S2, new ticket). Unchanged contracts: the marker format, `decisions.md` counting, row text and width, the pane's sections, the 15 s check's triggers, the plan-dir containment checks. Out-of-diff review findings: ticket, unless the finding is in a line this diff changes.

## 9. Amendments (append-only after `run`)

| id | date | whose ruling (`<the human>` · `default`) | section | was → now | why (reads without the conversation: no id this brief does not define) |
|---|---|---|---|---|---|
| W3-R1 | 2026-12-05 | the owner ("Go with reco") | §2 2b, 2c, 2d, 2e; §3 `register.tsx`, `model.ts`, README | 2b: a Skill call set the ticket before it ran → only after it succeeded (not `isError`, not `deny`); a typed command ran after the refresh → before it. 2c/2d: writes matched a listed marker by ticket name → by path (the tree's path or its real path), and a write whose call started before the latest skill call takes nothing. 2e: an in-process `/resume` kept the process's ticket → a classic `SessionStart` with source `resume` forgets it, and nothing is restored or stored under the id being left. `$.state` reads and writes of the ticket bounded to 2 s. The pane says `not shown (not this session's ticket)` for a listed marker of another ticket. | review round 1: lanes 3a and 3b reproduced each defect on the fake engine (wrong rows, a stale ticket after `/resume`); regression tests W3-1 to W3-12 failed before the fix; live: an interactive `/resume` restored the resumed session's ticket |
| W3-D8 | 2026-12-05 | the owner ("Go with reco"; reverses D9) | §2 2b; §3 `model.ts` | `fitsName`: `active-<ticket>` at most 255 UTF-8 bytes (`MAX_NAME_BYTES`) → at most 255 UTF-16 units (`MAX_NAME_UNITS`) | APFS on macOS holds 255 UTF-16 units (lane 3a, real file system: 248 `é` round-trips); bytes refused valid names |
| W3-D1 | 2026-12-05 | the owner ("Go with reco") | §6 | — → a Skill call may wait up to 2 s per stalled store or session call | the update now runs after the Skill call; tool calls already waited so |
| W3-R2 | 2026-12-05 | the owner ("Go with reco") | §2 2b, 2c, 2e; §3 `register.tsx`, README | 2e: any resume event forgot the ticket and marked the current id as left → only a resume to a session other than the one this process read in (the event's `session_id`) forgets, and the current id is marked as left only when it differs from that session. 2c: a written marker path matched only a listed tree or real path → also its directory's real path, looked up only when nothing matched. 2b: a result with a `deny` key was a refusal → only a `deny` that is set. README: a write counts only from a call that started after the skill call returned. | fix-review lane: a startup `--resume` lost its ticket for the whole process, a Write through a link alias of a tree was not taken, `{deny: undefined}` blocked the switch; regression tests W3-13 to W3-18 failed before the fix; live: startup `--resume` restored and stored, in-process `/resume` read the resumed ticket |
| W3-R3 | 2026-12-05 | the owner ("Go with reco") | §2 2c; §3 `register.tsx` | 2c: a marker path matched through its directory's real path set the ticket after the lookup with no further check → only if no skill call or resume came since its call started and the session still watches | fix-review lane 2: a skill call, a `/resume` or a direct write during the lookup was overridden (B10, B10b, B14); regression tests W3-20 to W3-22 failed before the fix |
| W3-D2 | 2026-12-05 | the owner ("Go with reco") | §4 | — → three lines stay without a test of their own: the 15 s check's settle, the `isError` check on a Bash result, a relative path with no working directory | review round 1: survivor mutants on these lines showed no reachable difference |
| W3-D3 | 2026-12-05 | default | §6 | — → a typed `/shawarma` command's answer waits for the band's update; the command itself runs first | fix-review 1: the Skill tool path waits the same |
| W3-D4 | 2026-12-05 | default | §6 | — → a hot reload between an in-process `/resume` and the session id's change can bring the old ticket back | fix-review 1: the id being left is a module variable, lost on reload; a narrow window |
| W3-D5 | 2026-12-05 | default | §6 | — → while the session watches, each written marker path outside the listed trees costs one real-path lookup, in turn, up to 2 s each | fix-review 2: the cost of the link-alias lookup (round 2) |
| W3-D6 | 2026-12-05 | default | §6 | — → when two refreshes overlap, the last to end may show an older scan until the next refresh | found in round 3; the same on the base |
| W3-D7 | 2026-12-05 | default | §6 | — → an alias lookup answering during a skill call's own state write can still override that call | fix-review 3: the gap is one `$.state` write; a fix would be a fourth review round |

> **What this is about:** a session that names no marker in its skill call (a link, a short id) or that never called the skill takes the first marker its own calls write. Q2 counted two kinds of write: a file tool's path, and the files Claude Code says a Bash call changed. On Claude Code 2.1.337 the second never arrives: no Bash result carried its changed-files list, in 5 headless sessions (8 calls, attack lane A2) and 1 interactive session (planner rerun), the session's own tracked change included. An older engine, 2.1.329, did send it (skills-s6qg P2). So today a marker written by Bash is not seen; a Write, Edit or NotebookEdit is. The rule Q2 is not wrong; the engine changed, or the field is internal (the d.ts marks it `@internal`).
>
> - **A (recommended).** Keep the Bash path as written; the README says 2.1.337 listed none and points to the Write tool or naming the ticket; a follow-up ticket finds out when the engine reports Bash changes to a mod. Reading: suite `361 pass` / `0 fail`; live M6 (Write) taken. The residue S1 widens to every Bash-written marker.
> - **B.** Remove the Bash path: only file tools count. Same behaviour on 2.1.337, less code; on an engine that sends the list again, Bash writes stay unseen. `unexecuted`.
> - **C.** Hold the plan until the engine question is answered. `unexecuted`.
>
> Residue under A: S1 and the follow-up in §5. Also listed at this stop, as DEFAULTs (silence accepts): D7 only a listed marker is taken and a listed ticket stops the watch; D8 the store keeps `{ticket, at}` and a resumed session watches again; D9 the name cap counts bytes, and the args must start with `plan` or `run`.

Ruled 2026-12-04, owner: "Go with reco": Q4 A; D7, D8, D9 as listed.

unruled: none

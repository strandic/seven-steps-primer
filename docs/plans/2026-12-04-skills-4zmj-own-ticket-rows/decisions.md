2026-12-04 | D1 DEFAULT | only the main session's skill calls set the ticket; a subagent's Skill call (agentId set) is ignored | lanes and workflow agents run inside the session's ticket; a subagent naming another ticket would switch the row
2026-12-04 | D2 DEFAULT | a call counts when the skill is `shawarma` or ends `:shawarma` and its args start `plan <token>` or `run <token>`; anything else leaves the ticket unchanged | spike Q1: names arrive with their plugin prefix (`sk:shaw`)
2026-12-04 | D3 DEFAULT | read the call at `command.run` (typed) and `tool.call` on Skill (model or orchestrator), never by parsing `skill.prompt` text | spike Q1, Q2: both give the args as fields; `skill.prompt` has them only in the prompt text
2026-12-04 | D4 DEFAULT | when the ticket's marker is in two trees, show both rows, the current tree first, the other labelled `other tree:` | a leftover marker in another tree should stay visible
2026-12-04 | D5 DEFAULT | after /clear the process keeps the ticket and writes it under the new session id, as claims do today | /clear gives a new id and no session.start (claude-code.d.ts SessionEndInput.reason)
2026-12-04 | D6 DEFAULT | version 0.4.0 | what a session shows changes
2026-12-04 | Q1 RULING | A: one picker setting `others`: hidden (default) · count · full | reco A; owner: "Go with reco"
2026-12-04 | Q2 RULING | A: the fallback takes only markers this session's own calls name by path (Write/Edit/NotebookEdit path, Bash changed files); no time windows | reco A; owner: "Go with reco"
2026-12-04 | Q3 RULING | A: remove worktree claims, time windows, open spans and the claim store; the store keeps only {ticket, at} per session; close blde, s475, 7y7p, 79iv, cq6n at merge | reco A; owner: "Go with reco"
2026-12-04 | D1 RULING | -: only the main session's skill calls set the ticket | reco -; owner: "Go with reco"
2026-12-04 | D2 RULING | -: skill `shawarma` or `*:shawarma`, args `plan <token>` or `run <token>` | reco -; owner: "Go with reco"
2026-12-04 | D3 RULING | -: read calls at command.run and tool.call on Skill, never skill.prompt text | reco -; owner: "Go with reco"
2026-12-04 | D4 RULING | -: the ticket's marker in two trees shows both, current tree first, the other labelled `other tree:` | reco -; owner: "Go with reco"
2026-12-04 | D5 RULING | -: after /clear the session keeps its ticket | reco -; owner: "Go with reco"
2026-12-04 | D6 RULING | -: version 0.4.0 | reco -; owner: "Go with reco"
2026-12-04 | D7 DEFAULT | only a marker the mod lists is taken (not one outside the scanned trees, not one the call deleted); once the ticket's own marker has been listed, the watch stops for good | attack lane X1, X3, A3b: an unlisted or deleted marker moved the ticket, and the end of a run let the next marker write move it
2026-12-04 | D8 DEFAULT | the store keeps {ticket, at} as Q3 says; a resumed session watches again until its ticket's marker is listed; a skill call made before the stored entry is read wins | attack lane: the sketch stored isArmed beyond Q3; X2: a late restore overrode a newer skill call
2026-12-04 | D9 DEFAULT | a ticket counts only if `active-<ticket>` fits 255 UTF-8 bytes, for an argument and for a stored entry; the args must start with `plan` or `run`, no leading space | attack lane A1, A1-a, A7: leading whitespace was accepted, the cap was 255 characters not bytes, and a stored entry had no cap
2026-12-04 | Q4 RULING | A: keep the Bash changed-files path; the README says 2.1.337 listed none and points to the Write tool; a follow-up ticket finds when the engine reports Bash changes to a mod | reco A; owner: "Go with reco"
2026-12-04 | D7 RULING | -: only a listed marker is taken; a listed ticket stops the watch | reco -; owner: "Go with reco"
2026-12-04 | D8 RULING | -: the store keeps {ticket, at}; a resumed session watches again; a skill call before the store read wins | reco -; owner: "Go with reco"
2026-12-04 | D9 RULING | -: the name cap counts 255 UTF-8 bytes of `active-<ticket>`; args start `plan` or `run`, no leading space | reco -; owner: "Go with reco"
2026-12-05 | W3R1 RULING | A: commit review round 1 as is (3a-F1 to F6, 3b-F1, F2, F4, F5, survivor tests); a fresh review lane on the fix commit before the gate | reco A; owner: "Go with reco"
2026-12-05 | D9 RULING | A: the name cap is 255 UTF-16 units of `active-<ticket>` (APFS and NTFS count units; ext4's 255 bytes is stricter); args start `plan` or `run`, no leading space | reco A; reverses D9; owner: "Go with reco"
2026-12-05 | W3D1 RULING | -: a Skill call may wait up to 2 s per stalled store or session call, as tool calls do (3b-F3) | reco -; owner: "Go with reco"
2026-12-05 | W3D2 RULING | -: the 15 s check's settle, the isError check on Bash, and a relative path with no cwd stay unpinned (3b O28, O37, O38) | reco -; owner: "Go with reco"
2026-12-05 | W3R2 RULING | A: commit review round 2 as is (fix1-F1 resume bound to the event's session, F2 alias real path, F3 deny set, F6 README); a fresh review lane on the fix commit before the gate | reco A; owner: "Go with reco"
2026-12-05 | W3D3 DEFAULT | the typed command's answer waits for the band's update, as the Skill path does (fix1-F4) | the command itself runs first; accepted with W3R2
2026-12-05 | W3D4 DEFAULT | a hot reload between a `/resume` and the id change may bring the old ticket back (fix1-F5) | a narrow window; `leaving` is a module variable; accepted with W3R2
2026-12-05 | W3R3 RULING | A: commit review round 3 (fix2-N1: re-check after the alias lookup); a fresh review lane on that fix only before the gate | reco A; owner: "Go with reco"
2026-12-05 | W3D5 DEFAULT | while armed, each written marker path outside the listed trees costs one lookup, in turn, up to 2 s each (fix2-N2) | a limit on a line the PR adds; accepted with W3R3
2026-12-05 | W3D6 DEFAULT | overlapping refreshes: the last to end may publish an older scan until the next refresh (pre-existing) | found in round 3; accepted with W3R3
2026-12-05 | W3D7 DEFAULT | a skill call sets the ticket before it bumps the write sequence; an alias lookup answering during that one state write can still override it (fix3-R1) | a narrow gap on lines the PR adds; a fix would be a fourth review round; listed at the gate stop

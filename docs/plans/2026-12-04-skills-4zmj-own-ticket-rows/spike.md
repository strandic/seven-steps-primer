# skills-4zmj — spike of the ticket's three questions

Planned 2026-12-04 (Opus 5.5; skill 0.11.1) at base `chore(shawarma-companion): 0.3.8 and changelog (skills-15ej)`. Engine: Claude Code 2.1.336.

## Setup

A probe mod and a stand-in skill plugin, both throwaway, loaded with `--plugin-dir` into headless sessions run from an empty folder. The probe writes one JSON file per event it sees: `session.start` (with `$.session.info()` and `$.store.keys()`), `command.run`, `prompt.submit`, `skill.prompt`, and `tool.call` for the `Skill` tool. The stand-in skill `sk:shaw` replies `DONE`. The probe and skill sources and the raw output sit under `reports/spike/` (local only).

```
P=(--plugin-dir <probe> --plugin-dir <sk> --model haiku --output-format json)
claude -p "${P[@]}" "/sk:shaw plan skills-test1"                                   # r1
claude -p "${P[@]}" --allowedTools Skill -- "Call the Skill tool with skill 'sk:shaw' and args 'run skills-test2'. Then stop."   # r2
claude -p "${P[@]}" -- "Say OK."                                                    # r3, parent
claude -p "${P[@]}" --resume <r3 id> -- "Say OK again."                             # r4
claude -p "${P[@]}" --resume <r3 id> --fork-session -- "Say OK thrice."             # r5
```

## Q1. Does a mod see another plugin's slash command, with its arguments? — Yes

EXECUTED (r1, session `337516d2…`). The typed `/sk:shaw plan skills-test1` raised, in order:

- `command.run`: `{"command": "sk:shaw", "args": "plan skills-test1", "origin": {"kind": "sdk"}, …}`
- `prompt.submit`: `{"text": "/sk:shaw plan skills-test1", "command": {"name": "sk:shaw", "args": "plan skills-test1"}, …}`
- `skill.prompt`: `{"skill": "sk:shaw", "pluginName": "sk", …}`, its text ending `ARGUMENTS: plan skills-test1`

No `tool.call` for `Skill`: a typed command does not go through the Skill tool. The name arrives with its plugin prefix (`sk:shaw`), so the shawarma skill arrives as `strandic:shawarma`.

Source: `claude-code.d.ts@2.1.336`, `PromptSubmitInput.command`: "The slash command the submission runs … A command that runs as a fork raises no `prompt.submit`." The shawarma skill does not run as a fork.

## Q2. Does `tool.call` give the Skill tool's input? — Yes

EXECUTED (r2, session `eaff766f…`). The model's Skill call raised `tool.call`: `{"tool": "Skill", "skill": "sk:shaw", "args": "run skills-test2", "tool_use_id": …}`, then `skill.prompt` with text ending `ARGUMENTS: run skills-test2`. The `prompt.submit` of that session carried no `command`.

Source: `claude-code.d.ts@2.1.336:26472` (`Skill: { skill: string; args?: string }`).

`skill.prompt` fires on both paths (and, per its doc, on a subagent preload), but it carries the arguments only inside the prompt text. Reading them from there would parse the skill's own words. `command.run` plus `tool.call` give them as fields.

## Q3. Does a forked session reach its parent's store entry? — Not by any API

EXECUTED (r3–r5).

| run | session id from `$.session.id()` | `$.store.keys()` at its start |
|---|---|---|
| r3 parent | `cc712bc4…` | `["k:cc712bc4…"]` |
| r4 `--resume` | `cc712bc4…` (same) | `["k:cc712bc4…"]` |
| r5 `--resume --fork-session` | `15bf96c6…` (new) | `["k:cc712bc4…", "k:15bf96c6…"]` |

The store is one per plugin, so the fork can read the parent's entry, but nothing tells it the parent's id: `SessionStartInput` is `{cwd, surface, isInteractive}`, and `$.session.info()` gives the fork's own `transcriptPath`, no parent. The fork's transcript names the parent id on 3 of its 50 lines, but that is the engine's file format, not an API. So a fork starts with no ticket. The ticket's fallback (step 3) catches it at its next own marker write; shawarma rewrites the marker at each step or wave.

## Prior readings this design rests on

- A Bash call's changed-files list is empty for a write outside the session's own working tree (skills-s6qg brief, S3 and probe P3, executed on 2.1.325). Not re-run here.
- A subagent's `tool.call` carries `agentId`; the main session's does not (`hooks/register.tsx`, the `isMain` test, in use since skills-s6qg).

# This folder, on the baseline

What the orchestrator adds to the baseline's rules; where the two differ, this file wins here.

## How sessions work together

- **A door-driven session is not a subagent.** It is a visible app window the person can watch, interrupt or close,
  with its own records on disk. The orchestrator does not start subagents or workflows (`.claude/settings.json` denies
  them): the work is done here, or in an app's window through its door.
- **Each app's Claude does its project's work under its project's rules.** The orchestrator says what is wanted, reads
  the answer, checks the result against output it has seen, and records here only what crosses projects.
- **Before typing into a door, read its screen.** A session mid-run is not interrupted; a message is sent when it is
  idle (`node scripts/test-door.mjs ready --app <id>`). An app is stopped by its own window or its process id, never by
  a name pattern that could match another window.
- **Faint text on an app's screen**, Claude Code's own suggestion for the next prompt, is not something anyone typed.

## Relaying the person's direction to another session

The person's words are often rough; the session that receives them should get the request as someone at the top of the
field would put it, and the person should be able to see what was passed on. The baseline rewrites each request in this
session before work begins (its rule "The user's input, rewritten first"); a direction typed into another session
through a door carries the same in three parts:

1. **The person's words, verbatim**, quoted, with the date.
2. **The rewrite in the field's terms**: each key term the one the field's own sources use for that thing -- the
   project's files, the documentation of the tools it is built with -- or plain words where there is none.
3. **What the rewrite narrows, widens or adds**, in one line, or "nothing".

When part 3 is not "nothing" -- the rewrite changes what is being asked -- the three parts are shown to the person, and
the relay waits for their yes. A relay that only passes on a decision the person has already worded (a go, a stop, an
acceptance) needs part 1 alone.

## What is filed where

- A change to a project's files is that project's: its commit, in its own repository, and its journal entry, written
  by the session that made it or, when this session made it, filed in that project's journal as well as here.
- This folder's journal records only what spans projects. A project's state is not copied here; this handoff points to
  the project's own.

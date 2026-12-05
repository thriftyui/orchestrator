# Orchestrator

This session is the orchestrator: the folder beside your projects, opened when work spans more than one of them, or
when an app is being built and needs to be rebuilt, reopened and tried from outside itself. Each project keeps its own
records and opens on its own; work that belongs to one project is done in that project's session. This folder holds
only what crosses projects: which project does what next, a check run in one project of another's work, a decision
that binds more than one. The person directs; Claude builds.

How Claude works here: the baseline plugin (its rules load at every start, and it rewrites each request before work
begins), and `.claude/rules/orchestrator.md` for what this folder adds.

## The projects

<!-- One row per project. Fill in when you set the orchestrator up, and keep it current. -->

| Project | Folder | Its records | Its app's id (if it has one) |
|---|---|---|---|
| my-app -- a desktop app made from Terminal and files | ~/Projects/my-app | handoff.md, journals/ | com.example.my-app |

At the start, read only the handoffs the task needs, from disk. A project's state is never carried here from memory or
from an older entry in this folder's journal.

## The doors

An app made from ThriftyUI's Terminal and files template has a test door in its development builds: this session types
into the app's terminal and reads its screen, as a person would, without living inside the app. One script drives every
door, picked by the app's id:

```
node scripts/test-door.mjs status --app <id>
node scripts/test-door.mjs type "..." --app <id>
node scripts/test-door.mjs wait 15 --app <id>        the screen once it settles
node scripts/test-door.mjs keys enter --app <id>
node scripts/test-door.mjs ready --app <id>          wait until it is safe to type
```

A development build is started in the app's folder (`npm run tauri dev`). The door's port and key are written to the
app's data folder (test-door.json) each time it opens; it is never in a release build.

Why from outside: a change to the app's Rust code rebuilds and reopens it, which ends any Claude Code session running in
the app's own terminal. This session is not in the app, so it rebuilds, reopens and tries it, and carries on.

## Files

- `handoff.md` -- where cross-project work stands, rewritten at each session's close.
- `journals/` -- one entry per session, append-only, cross-project decisions only.
- `ideas/`, `research/` -- ideas and investigations that span projects.
- `runs/` -- the log of runs and their output.

Run `/baseline:init` once to make them.

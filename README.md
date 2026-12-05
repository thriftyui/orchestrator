# Orchestrator

A folder that sits beside your projects, where one Claude Code session builds, runs and tries your desktop apps from
outside them. It is made to go with ThriftyUI's [Terminal and files](https://github.com/thriftyui/thriftyui/tree/main/templates/terminal-and-files)
template. Free and open source, under the MIT licence.

## Why from outside

Terminal and files is a desktop app with Claude Code in its own terminal, and the starting point for your own desktop
app built the same way. While you build that app, the Claude inside it is running in the very app it is changing. A
change to the app's Rust code makes the development build rebuild and reopen, and the terminal, with the Claude
session in it, closes with the old window.

The orchestrator's session is not in the app. It makes the change, lets the app rebuild, reopens it, and drives it
through its test door -- typing into the app's terminal and reading its screen, as you would -- then carries on.

## What is in it

- `CLAUDE.md` -- what the orchestrator is: your projects, their folders and records, each app's id. Fill in the table.
- `.claude/rules/orchestrator.md` -- how it works with the apps' sessions: each a visible window, never a subagent;
  read an app's screen before typing into it; your direction passed on with your own words beside the rewrite.
- `.claude/settings.json` -- the baseline plugin from ThriftyUI's plugin marketplace, auto memory off, and subagents and
  workflows denied.
- `scripts/test-door.mjs` -- drives any app's test door by its app id: `status`, `type`, `keys`, `screen`, `wait`,
  `shot`, `state`, `idle`, `ready`.

## The baseline, and your requests rewritten

The orchestrator runs on the [baseline](https://github.com/thriftyui/plugins/tree/main/baseline) plugin: claims checked
against a source or output that was seen, state kept in `handoff.md` and a journal from session to session, nothing
deleted or sent out by accident. The baseline also rewrites each request before work begins: what you type, however
rough, is turned into the clear request someone at the top of the field would act on, shown at the top of Claude's
reply as "Your request: ...", and the work is done from that. Your own words are kept as they are. Start a message with
`*` to skip it.

## Set it up

1. Use this repository as a template, or copy it, into a folder beside your projects (for example `~/Projects/orchestrator`, next to `~/Projects/my-app`).
2. Open Claude Code there and trust the folder: the baseline plugin is installed from the marketplace the settings
   name. Node.js is needed for its hooks.
3. Run `/baseline:init` to make `handoff.md`, `journals/`, `research/` and `ideas/`.
4. Fill in `CLAUDE.md`'s table: each project, its folder, and its app's id (the `identifier` in its
   `src-tauri/tauri.conf.json`).

## With Terminal and files

1. Make your app from the [Terminal and files](https://github.com/thriftyui/thriftyui/tree/main/templates/terminal-and-files)
   template, in its own folder beside the orchestrator's.
2. Start its development build there: `npm install`, then `npm run tauri dev`. The window opens with its test door.
3. In the app, open a project; Claude Code starts in its terminal.
4. In the orchestrator's session: `node scripts/test-door.mjs status --app <your app's id>` answers with the open
   project and whether its terminal runs. From there, ask the orchestrator for a change: it edits the app, the app
   rebuilds and reopens, and it tries the result through the door.

The door opens only in a development build (`cfg!(debug_assertions)`, false in a release build): an app you ship
never opens one. Its key is new each
time the app opens and is readable only by you, and it listens on this Mac only (127.0.0.1).

## Credits

The rewriting of each request follows the field's prompt improvement: severity1's
[claude-code-prompt-improver](https://github.com/severity1/claude-code-prompt-improver) (MIT) and the "Clarifying
Questions" phase of Anthropic's [feature-dev](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/feature-dev)
plugin.

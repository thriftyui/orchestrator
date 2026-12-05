// Talks to an app's test door: types into the app's terminal and reads its screen, so the orchestrator's Claude Code
// session drives an app from outside it, as a person would. Any app with the door works, by its app id -- an app made
// from ThriftyUI's Terminal and files template has it in its development builds (src-tauri/src/test_door.rs there),
// never in a release build.
//
//   node scripts/test-door.mjs status --app <id>
//   node scripts/test-door.mjs type "Add a notes file" --app <id>
//   node scripts/test-door.mjs keys esc|enter|up|down|tab|<raw text> --app <id>
//   node scripts/test-door.mjs screen --app <id>
//   node scripts/test-door.mjs wait [seconds] --app <id>     the screen once it has stopped changing (at most 120 s)
//   node scripts/test-door.mjs shot <file.png> --app <id> [--name "<window owner>"]
//                                                            a picture of the app's own window
//   node scripts/test-door.mjs state --app <id>              working | background | question | idle (door-state.mjs)
//   node scripts/test-door.mjs idle [quiet] [max] --app <id> wait until idle for `quiet` reads in a row (default 6,
//                                                            10 s apart); exits 2 after `max` seconds (default 3600)
//   node scripts/test-door.mjs ready [quiet] [max] --app <id> the same, but a turn waiting only on shells or monitors
//                                                            counts: safe to type
//
// The app id is the `identifier` in the app's src-tauri/tauri.conf.json. The door's port and key are in the app's
// data folder (~/Library/Application Support/<id>/test-door.json, readable by its owner only), written when the
// development build opens, and new each time it opens.

import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { connect } from 'node:net'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { doorState } from './door-state.mjs'

const args = process.argv.slice(2)
const at = args.indexOf('--app')
const app = at >= 0 ? args.splice(at, 2)[1] : null
const nameAt = args.indexOf('--name')
const windowName = nameAt >= 0 ? args.splice(nameAt, 2)[1] : null
if (!app) {
  console.error('Which app? --app <id>, the identifier in its src-tauri/tauri.conf.json.')
  process.exit(1)
}
const [op, ...rest] = args
const KEYS = { esc: '\u001b', enter: '\r', up: '\u001b[A', down: '\u001b[B', tab: '\t', 'shift-tab': '\u001b[Z' }

// Every answer says which app it came from, so an answer is never read as another app's.
console.error(`[${app}]`)

let door
try {
  door = JSON.parse(readFileSync(join(homedir(), 'Library/Application Support', app, 'test-door.json'), 'utf8'))
} catch {
  console.error(`No door for ${app}: is its development build open?`)
  process.exit(1)
}

/** One request, its answer. */
function ask(request) {
  return new Promise((resolve, reject) => {
    const socket = connect(door.port, '127.0.0.1', () => socket.write(JSON.stringify({ key: door.key, ...request }) + '\n'))
    let text = ''
    socket.on('data', (d) => {
      text += d
      if (text.includes('\n')) {
        socket.end()
        resolve(JSON.parse(text.slice(0, text.indexOf('\n'))))
      }
    })
    socket.on('error', reject)
  })
}

const show = (r) => {
  if (!r.ok) {
    console.error(r.error)
    process.exit(1)
  }
  if (r.lines) console.log(r.lines.join('\n').replace(/\n+$/, ''))
  else console.log(JSON.stringify(r))
}

if (op === 'status') show(await ask({ op: 'status' }))
else if (op === 'type') show(await ask({ op: 'type', text: rest.join(' ') }))
else if (op === 'keys') show(await ask({ op: 'keys', data: KEYS[rest[0]] ?? rest.join(' ') }))
else if (op === 'screen') show(await ask({ op: 'screen' }))
else if (op === 'wait') {
  // The screen read every second until it holds for `quiet` seconds, or 120 s pass.
  const quiet = Number(rest[0] ?? 4)
  let last = ''
  let same = 0
  let r
  for (let i = 0; i < 120; i++) {
    r = await ask({ op: 'screen' })
    if (!r.ok) break
    const now = r.lines.join('\n')
    same = now === last ? same + 1 : 0
    last = now
    if (same >= quiet) break
    await new Promise((res) => setTimeout(res, 1000))
  }
  show(r)
} else if (op === 'shot') {
  // The window's number from macOS's window list (CGWindowListCopyWindowInfo, through JavaScript for Automation),
  // its largest on-screen window; then screencapture of that window alone.
  // The window's owner is the app's program name, which may differ from its id: --name gives it.
  const name = windowName ?? app
  const js = `ObjC.import('CoreGraphics'); var l = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements, 0))); var w = l.filter(function (x) { return x.kCGWindowLayer === 0 && x.kCGWindowOwnerName === ${JSON.stringify(name)} }).sort(function (a, b) { return b.kCGWindowBounds.Width * b.kCGWindowBounds.Height - a.kCGWindowBounds.Width * a.kCGWindowBounds.Height }); w.length ? String(w[0].kCGWindowNumber) : ''`
  const id = execFileSync('osascript', ['-l', 'JavaScript', '-e', js], { encoding: 'utf8' }).trim()
  if (!id) {
    console.error(`${name} has no window on screen.`)
    process.exit(1)
  }
  const file = rest[0] ?? 'window.png'
  execFileSync('screencapture', ['-x', '-o', '-l', id, file])
  console.log(file)
} else if (op === 'state') {
  const r = await ask({ op: 'screen' })
  if (!r.ok) show(r)
  console.log(doorState(r.lines.join('\n')))
} else if (op === 'idle' || op === 'ready') {
  // Reads the screen every 10 s. 'idle' waits for no turn and no shells or monitors; 'ready' accepts a finished turn
  // still waiting on shells or monitors (it is safe to type). A read that fails stops it loudly, never counts as busy.
  const quiet = Number(rest[0] ?? 6)
  const max = Number(rest[1] ?? 3600)
  // 'question' is a finished turn that asks the person something: done, and waiting on an answer.
  const okStates = op === 'idle' ? ['idle', 'question'] : ['idle', 'question', 'background']
  const start = Date.now()
  let run = 0
  for (;;) {
    let r
    try {
      r = await ask({ op: 'screen' })
    } catch (e) {
      console.error(`The door did not answer: ${e.message}`)
      process.exit(1)
    }
    if (!r.ok) show(r)
    const s = doorState(r.lines.join('\n'))
    run = okStates.includes(s) ? run + 1 : 0
    if (run >= quiet) {
      console.log(`${s} after ${Math.round((Date.now() - start) / 1000)} s`)
      break
    }
    if ((Date.now() - start) / 1000 > max) {
      console.error(`still ${s} after ${max} s`)
      process.exit(2)
    }
    await new Promise((res) => setTimeout(res, 10000))
  }
} else {
  console.error('status | type <text> | keys <esc|enter|up|down|tab|text> | screen | wait [seconds] | shot <file.png> | state | idle [quiet] [max] | ready [quiet] [max]')
  process.exit(1)
}

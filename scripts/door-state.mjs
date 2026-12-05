// What a door-driven Claude Code session is doing, read from its screen: 'working' (a turn is in progress),
// 'background' (the turn is over, but shells or monitors it started still run, and may wake it), or 'idle'.
// Used by test-door.mjs's state, idle and ready commands, so no session hand-writes a watcher.
//
// Read from the bottom of the screen only (the spinner line, the input box and the status line), so a line in the
// conversation's history, such as an earlier "Background command ... completed", is never taken for the present.
// The cues, as Claude Code draws them (read through an app's door, Claude Code 2.1, late 2026):
//   - working: the status line's "esc to interrupt", which a narrow pane cuts to "esc to i" and an ellipsis; or a
//     spinner line, a verb in progress followed by an ellipsis (U+2026) and a parenthesis, as in
//     "Caramelizing... (thinking)" or "Orchestrating... (2m 11s, thinking)". A finished turn's line has no ellipsis
//     ("Cooked for 3m 25s, done").
//   - background: "N shell(s)" or "N monitor(s)" in the status line or the finished turn's line.
//   - question: idle, and the reply's last line ends in a question mark: the turn ended by asking the person
//     something, so it waits on an answer, not on nothing. The reply's last line is the last line above the input
//     box that is not the finished turn's summary ("Cooked for 3m, done" and its time), a recap or a tip.

const TAIL_LINES = 8
const ELLIPSIS = '…'
const RULE = '─'

/** The reply's last line above the input box, or ''. */
function lastReplyLine(lines) {
  let i = lines.length - 1
  while (i >= 0 && !lines[i].startsWith(RULE)) i--
  while (i >= 0 && lines[i].startsWith(RULE)) i--
  // Past the box's top rule and what sits between the rules (the prompt), to the first line above the box.
  while (i >= 0 && !lines[i].startsWith(RULE)) i--
  for (i -= 1; i >= 0; i--) {
    const l = lines[i]
    if (/\bfor (\d+h )?(\d+m )?\d+s\b/.test(l) && /\bdone\b/.test(l)) continue // the finished turn's summary
    if (/^\d{1,2}:\d{2} (AM|PM)$/.test(l) || /^(AM|PM)\b/.test(l)) continue // its time, wrapped
    if (/^\S? ?(recap|Tip):?/i.test(l.replace(/^[^\w]+/, '')) || /\(turn off recaps/.test(l)) continue
    return l
  }
  return ''
}

/** 'working' | 'background' | 'question' | 'idle', from the screen's text. */
export function doorState(screen) {
  const lines = String(screen ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
  const tail = lines.slice(-TAIL_LINES).join('\n')
  if (/esc to i/.test(tail) || new RegExp(`${ELLIPSIS}\\s*\\(`).test(tail)) return 'working'
  if (/\b\d+ (shells?|monitors?)\b/.test(tail)) return 'background'
  if (/\?["')\]]*$/.test(lastReplyLine(lines))) return 'question'
  return 'idle'
}

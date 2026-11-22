import { test } from 'claude-code/testing'
import * as model from '../hooks/model'
// R3's sweep (skills-1tr4): every length-3 sequence of these unit kinds, in every row field, at each width;
// the attack lane's field set (lane A3 changed line) plus a prepended mark (P) and ZWNJ (J).
const KINDS: Record<string, string> = {
  A: 'a',
  S: ' ',
  W: '\u6F22',
  E: '\u{1F600}',
  F: '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}',
  Z: '\u{1F600}\u200D\u{1F600}',
  M: '\u0301',
  H: '\u200B',
  B: '\u202E',
  C: '\u0007',
  L: '\u1100',
  V: '\u1161',
  R: '\u{1F1EF}',
  K: '1\uFE0F\u20E3',
  Q: '\uFE0F',
  T: '\u{E0041}',
  N: '\u0900\u093E',
  D: '\u2014',
  P: '\u0600',
  J: '\u200C',
}
const keys = Object.keys(KINDS)
const COLS = [0, 1, 2, 3, 4, 5, 8, 13, 21, 30, 34, 40, 41, 44, 60]
// Every non-ASCII code unit escaped, so the runner's console sees ASCII only.
const ascii = (v: unknown) => JSON.stringify(v).replace(/[^\x20-\x7e]/g, ch => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)
const m = model as any
const base = { step: 'run W1', since: 0, isEarlier: false, decisions: 3 }
const DASH = ' \u2014 '
// One test per first unit kind, each printing its own lines.
for (const a of keys) test(`sweep3 ${a}`, { timeoutMs: 600000 }, async () => {
  for (const b of keys) {
    const out: unknown[] = []
    for (const c of keys) {
      const unit = KINDS[a]! + KINDS[b]! + KINDS[c]!
      const k = a + b + c
      for (const columns of COLS) {
        out.push(['title', k, columns, m.rowText({ ...base, ticket: 'skills-x', title: `skills-x${DASH}${unit.repeat(4)}` }, columns)])
        out.push(['ticket', k, columns, m.rowText({ ...base, ticket: `t${unit}`, title: `t${unit}${DASH}x` }, columns)])
        out.push(['ticketB', k, columns, m.rowText({ ...base, ticket: `t${unit}`, title: `other${DASH}x` }, columns)])
        out.push(['step', k, columns, m.rowText({ ...base, ticket: 'skills-x', title: `skills-x${DASH}t`, step: `run ${unit}` }, columns)])
        out.push(['problem', k, columns, m.rowText({ ...base, ticket: 'skills-x', title: `skills-x${DASH}t`, problem: `plan dir not found: /${unit.repeat(9)}` }, columns)])
        out.push(['malformed', k, columns, m.rowText({ ...base, ticket: `t${unit}`, title: '', step: '', problem: 'malformed marker' }, columns)])
        out.push(['noticket', k, columns, m.rowText({ ...base, ticket: undefined, title: unit.repeat(4) }, columns)])
        out.push(['all', k, columns, m.rowText({ ...base, ticket: `t${unit}`, title: `t${unit}${unit}`, step: unit, problem: unit.repeat(3), context: 42, isStale: true }, columns)])
      }
      out.push(['clean3', k, 0, JSON.stringify([m.clean(unit), m.clean(m.clean(unit)), m.clean(`${unit}\n${unit}`, true), m.clean(m.clean(`${unit}\n${unit}`, true), true)])])
    }
    console.log('SWEEP3 ' + ascii(out))
  }
})

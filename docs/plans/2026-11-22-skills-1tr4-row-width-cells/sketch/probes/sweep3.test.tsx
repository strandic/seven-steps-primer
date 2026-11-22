import { test } from 'claude-code/testing'
import * as model from '../hooks/model'
// Unit kinds (spike q2): each one cluster or one code point that forms or breaks clusters.
const KINDS: Record<string, string> = {
  A: 'a', S: ' ', W: '\u6F22', E: '\u{1F600}', F: '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}', Z: '\u{1F600}\u200D\u{1F600}',
  M: '\u0301', H: '\u200B', B: '\u202E', C: '\u0007', L: '\u1100', V: '\u1161', R: '\u{1F1EF}', K: '1\uFE0F\u20E3',
  Q: '\uFE0F', T: '\u{E0041}', N: '\u0900\u093E', D: '\u2014',
}
const keys = Object.keys(KINDS)
// Every non-ASCII code unit escaped, so the runner's console sees ASCII only.
const ascii = (v: unknown) => JSON.stringify(v).replace(/[^\x20-\x7e]/g, ch => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`)
const COLS = [0, 1, 2, 3, 4, 5, 8, 13, 21, 30, 34, 40, 41, 44, 60]
const m = model as any
const base = { step: 'run W1', since: 0, isEarlier: false, decisions: 3 }
// One test per first unit kind: the runner keeps a bounded amount of each test's console output.
for (const a of keys) test(`sweep3 ${a}`, { timeoutMs: 300000 }, async () => {
  const out: unknown[] = []
  for (const b of keys) for (const c of keys) {
    const unit = KINDS[a]! + KINDS[b]! + KINDS[c]!
    const title = `skills-x \u2014 ${unit.repeat(4)}`
    for (const columns of COLS) out.push(['title', a + b + c, columns, m.rowText({ ...base, ticket: 'skills-x', title }, columns)])
    out.push(['clean3', a + b + c, 0, JSON.stringify([m.clean(unit), m.clean(m.clean(unit)), m.clean(unit + '\n' + unit, true), m.clean(m.clean(unit + '\n' + unit, true), true)])])
  }
  console.log('SWEEP3 ' + ascii(out.splice(0)))
})
test('sweep3 pairs', { timeoutMs: 300000 }, async () => {
  const out: unknown[] = []
  for (const a of keys) for (const b of keys) {
    const unit = KINDS[a]! + KINDS[b]!
    for (const columns of [0, 1, 5, 21, 40]) {
      out.push(['ticket', a + b, columns, m.rowText({ ...base, ticket: `t${unit}`, title: `t${unit} \u2014 x` }, columns)])
      out.push(['step', a + b, columns, m.rowText({ ...base, ticket: 'skills-x', title: 'skills-x \u2014 t', step: `run ${unit}` }, columns)])
      out.push(['problem', a + b, columns, m.rowText({ ...base, ticket: 'skills-x', title: 'skills-x \u2014 t', problem: `plan dir not found: /${unit.repeat(9)}` }, columns)])
      out.push(['malformed', a + b, columns, m.rowText({ ...base, ticket: `t${unit}`, title: '', step: '', problem: 'malformed marker' }, columns)])
      out.push(['clean2', a + b, 0, JSON.stringify([m.clean(unit), m.clean(m.clean(unit)), m.clean(unit + '\n' + unit, true), m.clean(m.clean(unit + '\n' + unit, true), true)])])
    }
  }
  console.log('SWEEP3 ' + ascii(out.splice(0)))
})

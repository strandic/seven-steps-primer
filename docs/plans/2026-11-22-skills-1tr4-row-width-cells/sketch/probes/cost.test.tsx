import { test } from 'claude-code/testing'
import * as model from '../hooks/model'
const KINDS: Record<string, string> = { ascii: 'a', cjk: '\u6F22', emoji: '\u{1F600}', zwsp: 'a\u200B', marks: '\u0301', zwjchain: '\u{1F600}\u200D', flags: '\u{1F1EF}\u200B', bidi: 'a\u202E' }
test('cost', { timeoutMs: 600000 }, async () => {
  const m = model as any
  const now = () => (globalThis as any).performance?.now?.() ?? Date.now()
  const out: unknown[] = []
  for (const [kind, unit] of Object.entries(KINDS)) {
    for (const n of [1_000, 4_000, 16_000, 64_000, 256_000, 1_024_000]) {
      const title = `skills-x \u2014 ${kind === 'marks' ? 'a' : ''}${unit.repeat(Math.ceil(n / unit.length))}`
      let best = Infinity
      for (let k = 0; k < 3; k++) {
        const t0 = now()
        m.rowText({ ticket: 'skills-x', title, step: 'run W1', since: 0, isEarlier: false, decisions: 3, problem: undefined }, 120)
        best = Math.min(best, now() - t0)
      }
      let bestClean = Infinity
      for (let k = 0; k < 3; k++) { const t0 = now(); m.clean(title, true); bestClean = Math.min(bestClean, now() - t0) }
      out.push([kind, n, Math.round(best * 1000) / 1000, Math.round(bestClean * 1000) / 1000])
    }
  }
  console.log('COST ' + JSON.stringify(out))
})

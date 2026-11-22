import { test } from 'claude-code/testing'
import * as model from '../hooks/model'
test('join', { timeoutMs: 600000 }, async () => {
  const m = model as any
  const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  const one = (s: string) => { let n = 0; for (const _ of seg.segment(s)) n++; return n === 1 }
  const misses = new Set<string>()
  let joins = 0
  for (let cp = 0; cp <= 0x10FFFF; cp++) {
    if (cp >= 0xD800 && cp <= 0xDFFF) continue
    const c = String.fromCodePoint(cp)
    for (let a = 0x20; a <= 0x7E; a++) {
      const n = String.fromCharCode(a)
      if (one(c + n)) { joins++; if (!m.mayJoin(c, n)) misses.add(cp.toString(16)) }
    }
  }
  console.log('JOIN ' + JSON.stringify({ joins, misses: [...misses] }))
})

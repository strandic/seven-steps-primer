import { test } from 'claude-code/testing'
import * as model from '../hooks/model'
import { SEQS } from './emoji-corpus'
test('sweep', { timeoutMs: 300000 }, async () => {
  const m = model as any
  let singles = ''
  for (let cp = 0; cp <= 0x10FFFF; cp++) {
    if (cp >= 0xD800 && cp <= 0xDFFF) { singles += '-'; continue }
    const ch = String.fromCodePoint(cp)
    const c = m.clean(ch)
    const tag = c === ch ? 'k' : c === '' ? 'd' : c === ' ' ? 's' : 'x'
    singles += tag + String(m.cellWidth(c))
  }
  console.log('SINGLES ' + singles)
  console.log('SEQS ' + JSON.stringify(SEQS.map(s => { const c = m.clean(s); return [c, m.cellWidth(c)] })))
})

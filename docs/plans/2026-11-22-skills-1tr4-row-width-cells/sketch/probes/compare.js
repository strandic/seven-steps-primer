const fs = require('fs')
const text = fs.readFileSync(process.argv[2], 'utf8')
const line = p => text.split('\n').find(l => l.includes(p + ' ')).split(p + ' ')[1]
const e0r = /[\u17A4\u17D8\u261D\u26F9\u270C\u270D\u2E3A\u2E3B\u3248-\u324F\u{1F1E6}-\u{1F1FF}\u{1F3CB}\u{1F3CC}\u{1F574}\u{1F575}\u{1F590}\u{1F93B}\u{1F946}]/u
const host = s => { const b = Bun.stringWidth(s, { ambiguousIsNarrow: true }); return b + (b === 1 && e0r.test(s) ? 1 : 0) }
const singles = line('SINGLES')
let i = 0, under = [], over = 0, eq = 0, tags = { k: 0, d: 0, s: 0, x: 0 }, overBy = {}
for (let cp = 0; cp <= 0x10FFFF; cp++) {
  if (singles[i] === '-') { i++; continue }
  const tag = singles[i], w = +singles[i + 1]; i += 2; tags[tag]++
  const ch = String.fromCodePoint(cp), c = tag === 'k' ? ch : tag === 'd' ? '' : ' '
  const h = host(c)
  if (w < h) under.push(cp.toString(16) + ':' + w + '<' + h)
  else if (w > h) { over++; const k = cp.toString(16).padStart(5,'0').slice(0, 3); overBy[k] = (overBy[k] || 0) + 1 } else eq++
}
console.log('singles', tags, 'eq', eq, 'over', over, 'under', under.length)
console.log('under sample', under.slice(0, 40).join(' '))
const top = Object.entries(overBy).sort((a, b) => b[1] - a[1]).slice(0, 15); console.log('over by block (first 3 hex digits)', JSON.stringify(top))
const seqs = JSON.parse(line('SEQS'))
let su = [], so = [], se = 0
for (const [c, w] of seqs) { const h = host(c); if (w < h) su.push([c, w, h]); else if (w > h) so.push([c, w, h]); else se++ }
console.log('seqs', seqs.length, 'eq', se, 'over', so.length, 'under', su.length)
console.log('seq under', JSON.stringify(su.slice(0, 20)))
console.log('seq over', JSON.stringify(so.slice(0, 20)))

const fs = require('fs')
const rows = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(l => l.startsWith('SWEEP3 ')).flatMap(l => JSON.parse(l.slice(7)))
const e0r = /[\u17A4\u17D8\u261D\u26F9\u270C\u270D\u2E3A\u2E3B\u3248-\u324F\u{1F1E6}-\u{1F1FF}\u{1F3CB}\u{1F3CC}\u{1F574}\u{1F575}\u{1F590}\u{1F93B}\u{1F946}]/u
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
// Host stand-in: Bun.stringWidth per grapheme + the host's +1 (e0r when Bun says 1) + Indic spacing marks (m class, Devanagari part).
const host = s => { let n = 0; for (const { segment: g } of seg.segment(s)) { const b = Bun.stringWidth(g, { ambiguousIsNarrow: true }); n += b + (b === 1 && e0r.test(g) ? 1 : 0) + (g.match(/[\u093B\u093E-\u0940\u0949-\u094C]/g) || []).length } return n }
const whole = s => Bun.stringWidth(s, { ambiguousIsNarrow: true })
const hidden = /[\u00AD\u034F\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200D\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB\u{1107F}\u{13430}-\u{1343F}\u{16FE4}\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}]/u
const rgiPrefix = /^\p{RGI_Emoji}/v
const bad = { over: [], overWhole: [], lone: [], hidden: [], ctl: [], clean2: [] }
let n = 0, slack = {}
for (const [field, kinds, cols, out] of rows) {
  n++
  if (field === 'clean2' || field === 'clean3') { const [a, b, c, d] = JSON.parse(out); if (a !== b || c !== d) bad.clean2.push(kinds); continue }
  const h = host(out)
  if (h > cols) bad.over.push([field, kinds, cols, h, out])
  if (whole(out) > cols) bad.overWhole.push([field, kinds, cols])
  if (!out.isWellFormed()) bad.lone.push([field, kinds, cols])
  for (const { segment: g } of seg.segment(out)) { const pre = rgiPrefix.exec(g)?.[0] ?? ''; const based = pre !== '' || !hidden.test(String.fromCodePoint(g.codePointAt(0))); if ([...g.slice(pre.length)].some((ch, j) => hidden.test(ch) && !(based && (pre !== '' || j > 0) && new RegExp('[\\uFE00-\\uFE0F\\u180B-\\u180D\\u180F\\u{E0100}-\\u{E01EF}]', 'u').test(ch)))) { bad.hidden.push([field, kinds, cols, JSON.stringify(g)]); break } }
  if (new RegExp('[\\u0000-\\u001F\\u007F-\\u009F\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\u2028\\u2029]').test(out)) bad.ctl.push([field, kinds, cols])
  const k = field + ':' + Math.min(cols - h, 3); slack[k] = (slack[k] || 0) + 1
}
console.log('rows', n)
for (const [k, v] of Object.entries(bad)) console.log(k, v.length, JSON.stringify(v.slice(0, 6)))
console.log('slack (cols - host width, capped 3)', JSON.stringify(slack))

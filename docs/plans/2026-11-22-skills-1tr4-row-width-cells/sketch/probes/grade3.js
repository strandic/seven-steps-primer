// R3 grader (skills-1tr4). Usage: bun grade3.js <runner output>
// Host stand-in, after the attack lane's oracle.ts: public Bun 1.3.11 Bun.stringWidth (ambiguous narrow) per
// grapheme, plus each spacing mark of the host's m class (cap 8), plus 1 when Bun says 1 and the grapheme holds
// an e0r character (research report section 1). A second, segmenter-free bound: whole-string Bun + every m and
// e0r character. Checks: width <= columns under both, well-formed, no control or bidi character, no hidden
// character outside the kept cases (an RGI emoji prefix, a selector after a visible start, U+200C and U+200D
// per ruling Q4), and clean run twice equals once.
const fs = require('fs')
const rows = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter(l => l.startsWith('SWEEP3 ')).flatMap(l => JSON.parse(l.slice(7)))
const mcls = new RegExp('[\u093B\u093E-\u0940\u0949-\u094C\u0982\u09BE-\u09C0\u09C7\u09C8\u09CB\u09CC\u09D7\u0A3E-\u0A40\u0ABE-\u0AC0\u0AC9\u0ACB\u0ACC\u0B02\u0B3E\u0B40\u0B47\u0B48\u0B4B\u0B4C\u0B57\u0BBE\u0BBF\u0BC1\u0BC2\u0BC6-\u0BC8\u0BCA-\u0BCC\u0BD7\u0C01\u0C02\u0C41-\u0C44\u0C82\u0CBE\u0CC0-\u0CC4\u0CC7\u0CC8\u0CCA\u0CCB\u0CD5\u0CD6\u0D02\u0D3E-\u0D40\u0D46-\u0D48\u0D4A-\u0D4C]', 'gu')
const e0r = new RegExp('[\u17A4\u17D8\u261D\u26F9\u270C\u270D\u2E3A\u2E3B\u3248-\u324F\u{1f1e6}-\u{1f1ff}\u{1f3cb}\u{1f3cc}\u{1f574}\u{1f575}\u{1f590}\u{1f93b}\u{1f946}]', 'u')
const e0rAll = new RegExp(e0r.source, 'gu')
const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const bw = s => Bun.stringWidth(s, { ambiguousIsNarrow: true })
const host = s => { let n = 0; for (const { segment: g } of seg.segment(s)) { const b = bw(g); n += b + Math.min((g.match(mcls) || []).length, 8) + (b === 1 && e0r.test(g) ? 1 : 0) } return n }
const upper = s => bw(s) + (s.match(mcls) || []).length + (s.match(e0rAll) || []).length
const hidden = new RegExp('[\\u00AD\\u034F\\u115F\\u1160\\u17B4\\u17B5\\u180B-\\u180F\\u200B\\u2060-\\u206F\\u3164\\uFE00-\\uFE0F\\uFEFF\\uFFA0\\uFFF0-\\uFFFB\\u{1107F}\\u{13430}-\\u{1343F}\\u{16FE4}\\u{1BCA0}-\\u{1BCA3}\\u{1D173}-\\u{1D17A}\\u{E0000}-\\u{E0FFF}]', 'u')
const selector = new RegExp('[\\uFE00-\\uFE0F\\u180B-\\u180D\\u180F\\u{E0100}-\\u{E01EF}]', 'u')
const rgiPrefix = /^\p{RGI_Emoji}/v
const ctl = new RegExp('[\\u0000-\\u001F\\u007F-\\u009F\\u061C\\u200E\\u200F\\u202A-\\u202E\\u2066-\\u2069\\u2028\\u2029]')
const bad = { over: [], overUpper: [], lone: [], ctl: [], hidden: [], clean2: [] }
let n = 0
for (const [field, kinds, cols, out] of rows) {
  n++
  if (field === 'clean3') { const [a, b, c, d] = JSON.parse(out); if (a !== b || c !== d) bad.clean2.push(kinds); continue }
  if (host(out) > cols) bad.over.push([field, kinds, cols, host(out), out])
  if (!e0r.test(out) && upper(out) > cols) bad.overUpper.push([field, kinds, cols])
  if (!out.isWellFormed()) bad.lone.push([field, kinds, cols])
  if (ctl.test(out)) bad.ctl.push([field, kinds, cols])
  for (const { segment: g } of seg.segment(out)) {
    const pre = rgiPrefix.exec(g)?.[0] ?? ''
    const based = pre !== '' || !hidden.test(String.fromCodePoint(g.codePointAt(0)))
    if ([...g.slice(pre.length)].some((ch, j) => hidden.test(ch) && !(based && (pre !== '' || j > 0) && selector.test(ch)))) { bad.hidden.push([field, kinds, cols, JSON.stringify(g)]); break }
  }
}
console.log('rows', n)
for (const [k, v] of Object.entries(bad)) console.log(k, v.length, JSON.stringify(v.slice(0, 6)))

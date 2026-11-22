import { test } from 'claude-code/testing'
import { rowText } from '../hooks/model'
import { TITLES } from './real-titles'
test('real', { timeoutMs: 600000 }, async () => {
  const out: string[] = []
  for (const title of TITLES) {
    const ticket = title.split(' ')[0]
    for (const columns of [40, 60, 80, 120, 200]) out.push(rowText({ ticket, title, step: 'run W1', since: 0, isEarlier: false, decisions: 3 }, columns))
  }
  console.log('REAL ' + JSON.stringify({ titles: TITLES.length, rows: out.length, out }))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseRef, parsePsalms, lessonSteps } from './passages'
import { readingsFor } from './lessons'

const day = (s: string) => new Date(`${s}T00:00:00Z`)

test('references read as spans', () => {
  assert.deepEqual(parseRef('Isa 49:1-12'), [{ book: 'Isa', fromCh: 49, fromV: 1, toCh: 49, toV: 12 }])
  assert.deepEqual(parseRef('Ezek 2'), [{ book: 'Ezek', fromCh: 2, fromV: null, toCh: 2, toV: null }])
  assert.deepEqual(parseRef('Mark 2:23-3:12'), [{ book: 'Mark', fromCh: 2, fromV: 23, toCh: 3, toV: 12 }])
  assert.deepEqual(parseRef('Sir 38:1-end'), [{ book: 'Sir', fromCh: 38, fromV: 1, toCh: 38, toV: null }])
  assert.equal(parseRef('Isa 1; Isa 2:1-5').length, 2)
  assert.deepEqual(parsePsalms('2, 57, 111').map((s) => s.fromCh), [2, 57, 111])
  assert.deepEqual(parsePsalms('119:33-72'), [{ book: 'Ps', fromCh: 119, fromV: 33, toCh: 119, toV: 72 }])
  assert.deepEqual(parsePsalms('132-135')[0], { book: 'Ps', fromCh: 132, fromV: null, toCh: 135, toV: null })
})

test('every reading in the calendar has its text in the Revised Version', () => {
  for (let t = Date.UTC(2026, 10, 29); t <= Date.UTC(2028, 0, 17); t += 864e5) {
    const d = new Date(t)
    const steps = lessonSteps(d)
    assert.equal(steps.length, 6, d.toISOString())
    for (const s of steps) assert.ok(s.passages.length && s.passages.every((c) => c.verses.length), `${d.toISOString().slice(0, 10)} ${s.id} ${s.ref}`)
  }
})

test('a passage keeps to its verses', () => {
  const steps = lessonSteps(day('2027-01-25'))
  const first = steps.find((s) => s.id === 'mp-1')!
  assert.equal(first.ref.startsWith('Isaiah 49'), true)
  assert.deepEqual([first.passages[0].verses[0].n, first.passages[0].verses.at(-1)!.n], [1, 12])
  const ps = steps[0]
  assert.equal(ps.ref, 'Psalm 119:33–72')
  assert.equal(ps.passages[0].verses.length, 40)
  assert.equal(readingsFor(day('2027-03-28')).psalms.proper, true)
  assert.equal(lessonSteps(day('2027-03-28'))[0].label, 'The proper psalms')
})

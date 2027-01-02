import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawTimes, mergeLines, seeded, strokePath } from './quote-ink'

test('pieces on one printed line become one stroke, and a wrapped line starts another', () => {
  const lines = mergeLines([
    { left: 100, top: 10, width: 80, height: 20 },
    { left: 180, top: 11, width: 40, height: 20 }, // a word in italics
    { left: 0, top: 50, width: 120, height: 20 },  // the next line
    { left: 120, top: 50, width: 0, height: 20 },  // an empty piece
  ])
  assert.deepEqual(lines, [
    { left: 100, top: 10, width: 120, height: 21 },
    { left: 0, top: 50, width: 120, height: 20 },
  ])
})

test('a seed always draws the same stroke, and another seed a different one', () => {
  assert.equal(strokePath(300, 12, seeded(7)), strokePath(300, 12, seeded(7)))
  assert.notEqual(strokePath(300, 12, seeded(7)), strokePath(300, 12, seeded(8)))
})

test('a stroke is a closed path that stays inside its box, however short the line', () => {
  for (const width of [8, 40, 300, 900]) {
    for (let seed = 0; seed < 50; seed++) {
      const d = strokePath(width, 12, seeded(seed))
      assert.match(d, /^M.*Z$/)
      assert.ok(!d.includes('NaN'))
      const nums = d.match(/-?\d+\.\d/g)!.map(Number)
      nums.forEach((n, i) => {
        const max = i % 2 ? 12 : width
        assert.ok(n >= -2 && n <= max + 2, `${n} outside ${max} (width ${width}, seed ${seed})`)
      })
    }
  }
})

test('lines are drawn one after another, and a long passage never takes more than 1.6 seconds', () => {
  const t = drawTimes([200, 300])
  assert.equal(t[0].delay, 0)
  assert.equal(t[1].delay, t[0].duration)
  assert.ok(t[1].duration > t[0].duration)
  const long = drawTimes(Array(12).fill(600))
  assert.ok(long[11].delay + long[11].duration <= 1610)
  assert.deepEqual(drawTimes([]), [])
})

test('a browser rect, whose sides live on its prototype, keeps its size', () => {
  class Rect { get left() { return 5 } get top() { return 6 } get width() { return 70 } get height() { return 20 } }
  assert.deepEqual(mergeLines([new Rect()]), [{ left: 5, top: 6, width: 70, height: 20 }])
})

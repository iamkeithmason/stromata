import { test } from 'node:test'
import assert from 'node:assert/strict'
import data from './people.json'
import { RED_LETTER, BLACK_LETTER } from './calendar'
import { rememberedOn } from './people'

const day = (s: string) => new Date(`${s}T00:00:00Z`)

test('every name in the Kalendar has a card, and nothing else does', () => {
  const keys = new Set(data.people.map((p) => p.key))
  for (const k of Object.keys(RED_LETTER)) assert.ok(keys.has(k), `missing ${k}`)
  for (const k of Object.keys(BLACK_LETTER)) assert.ok(keys.has(k), `missing ${k}`)
  assert.equal(keys.size, Object.keys(RED_LETTER).length + Object.keys(BLACK_LETTER).length)
})

test('the cards follow the house style and carry only public-domain pictures', () => {
  for (const p of data.people) {
    assert.ok(!JSON.stringify(p).includes('—'), `em dash in ${p.key}`)
    assert.ok(p.summary.split(/\s+/).length <= 70, `long summary ${p.key}`)
    if (p.portrait) {
      assert.match(p.portrait.licence, /public domain/i, p.key)
      assert.match(p.portrait.image_url, /^https:\/\/(upload|thumb)\.wikimedia\.org\//, p.key)
    }
    for (const pl of p.places) {
      assert.ok(Math.abs(pl.lat) <= 90 && Math.abs(pl.lng) <= 180, `${p.key} ${pl.name}`)
    }
  }
})

test('a card shows on the day the name is kept', () => {
  assert.equal(rememberedOn(day('2027-01-25'))?.key, 'conversion_paul')
  assert.equal(rememberedOn(day('2027-01-18'))?.key, '01-18')
  // The Annunciation moved to 6 April 2027 by the 1928 rules takes its card with it.
  assert.equal(rememberedOn(day('2027-04-06'))?.key, 'annunciation')
  assert.equal(rememberedOn(day('2027-03-25')), null)
  // A black-letter name on a Sunday is printed but not kept: no card.
  assert.equal(rememberedOn(day('2027-01-24')), null)
  // A plain weekday.
  assert.equal(rememberedOn(day('2027-01-19')), null)
})

test('every card with a portrait has its display copy in public/people', async () => {
  const fs = await import('node:fs')
  const { portraitSrc } = await import('./people-shared')
  for (const p of data.people) {
    if (p.portrait) assert.ok(fs.existsSync(`public${portraitSrc(p as never)}`), `missing portrait for ${p.key}`)
  }
})

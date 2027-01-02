import { test } from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { cardObjectName, portraitForCard, visibleWindow, CARD_WIDTH, CARD_HEIGHT } from './portrait-card.mjs'
import { renderCard, syncPortraitCard, syncPortraitCardById } from './portrait-card-store.mjs'

const BASE = 'https://x.supabase.co/storage/v1/object/public/authors/'
const author = (over = {}) => ({
  id: 'a1', slug: 'jerome', image_url: `${BASE}jerome-1.jpg`,
  image_focus_x: 40, image_focus_y: 20, image_zoom: 2.15, image_card_url: null, ...over,
})
const withCard = (over) => {
  const a = author(over)
  return { ...a, image_card_url: BASE + cardObjectName(a) }
}

test('a current card is drawn unzoomed', () => {
  const a = withCard()
  assert.deepEqual(portraitForCard(a), { imageUrl: a.image_card_url, imageZoom: 1 })
})

test('a card cut from another portrait or framing is never shown', () => {
  for (const change of [
    { image_url: `${BASE}jerome-2.jpg` }, { image_focus_x: 41 }, { image_focus_y: 0 }, { image_zoom: 2.2 },
  ]) {
    const a = { ...withCard(), ...change }
    assert.equal(portraitForCard(a).imageUrl, a.image_url)
    assert.equal(portraitForCard(a).imageZoom, a.image_zoom)
  }
})

test('no portrait, or one hosted elsewhere, has no card', () => {
  assert.deepEqual(portraitForCard(author({ image_url: null })), { imageUrl: null, imageZoom: 2.15 })
  assert.equal(cardObjectName(author({ image_url: 'https://upload.wikimedia.org/a.jpg' })), null)
})

test('the crop is the window LancetArch shows', () => {
  // Landscape 960x480, unzoomed: full height, width 480 * 200/380, centred.
  const centred = { image_focus_x: 50, image_focus_y: 50, image_zoom: 1 }
  assert.deepEqual(visibleWindow(960, 480, centred), { left: 354, top: 0, width: 253, height: 480 })
  // Zoom 2 halves the window about the focal point; 0/100 pins it to a corner.
  const corner = { image_focus_x: 0, image_focus_y: 100, image_zoom: 2 }
  assert.deepEqual(visibleWindow(960, 480, corner), { left: 0, top: 240, width: 126, height: 240 })
})

test('the crop never leaves the image', () => {
  for (const [w, h] of [[1, 1], [37, 801], [800, 41], [420, 798]])
    for (const x of [0, 33, 100]) for (const z of [1, 1.35, 3, 9]) {
      const c = visibleWindow(w, h, { image_focus_x: x, image_focus_y: x, image_zoom: z })
      assert.ok(c.left >= 0 && c.top >= 0 && c.width >= 1 && c.height >= 1)
      assert.ok(c.left + c.width <= w && c.top + c.height <= h)
    }
})

const solid = (width, height) =>
  sharp({ create: { width, height, channels: 3, background: '#806040' } }).jpeg().toBuffer()

test('a card is WebP, bounded, and never enlarged', async () => {
  const plain = { image_focus_x: 50, image_focus_y: 50, image_zoom: 1 }
  const big = await sharp(await renderCard(await solid(1000, 1900), plain)).metadata()
  assert.deepEqual([big.format, big.width, big.height], ['webp', CARD_WIDTH, CARD_HEIGHT])
  const small = await sharp(await renderCard(await solid(200, 380), plain)).metadata()
  assert.deepEqual([small.width, small.height], [200, 380])
})

function fakeSupabase(portrait, { failUpdate } = {}) {
  const calls = { uploads: [], updates: [] }
  return {
    calls,
    storage: { from: () => ({
      download: async () => ({ data: new Blob([portrait]), error: null }),
      upload: async (path) => { calls.uploads.push(path); return { error: null } },
      getPublicUrl: (path) => ({ data: { publicUrl: BASE + path } }),
    }) },
    from: () => ({
      update: (row) => ({ eq: async () => {
        calls.updates.push(row)
        return { error: failUpdate ? { message: 'no such column' } : null }
      } }),
      select: () => ({ eq: () => ({ single: async () => ({ data: author(), error: null }) }) }),
    }),
  }
}

test('sync builds a missing card, and the page then uses it', async () => {
  const db = fakeSupabase(await solid(600, 900))
  const a = author()
  assert.equal((await syncPortraitCard(db, a)).status, 'built')
  const saved = { ...a, ...db.calls.updates[0] }
  assert.equal(portraitForCard(saved).imageUrl, saved.image_card_url)
  assert.equal((await syncPortraitCard(db, saved)).status, 'current')
  assert.equal(db.calls.uploads.length, 1)
})

test('removing the portrait clears the card', async () => {
  const db = fakeSupabase(null)
  assert.equal((await syncPortraitCard(db, { ...withCard(), image_url: null })).status, 'cleared')
  assert.deepEqual(db.calls.updates, [{ image_card_url: null }])
})

test('a failed card does not fail the admin save', async (t) => {
  t.mock.method(console, 'warn', () => {})
  await syncPortraitCardById(fakeSupabase(await solid(600, 900), { failUpdate: true }), 'a1')
  assert.equal(console.warn.mock.callCount(), 1)
})

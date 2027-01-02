/**
 * portrait-card-store.mjs: cut, encode and store an author's grid card.
 *
 * Shared by the admin author routes (on save) and scripts/build-portrait-cards.mjs
 * (the backfill). The naming and the crop are portrait-card.mjs.
 */

import sharp from 'sharp'
import {
  CARD_WIDTH,
  CARD_HEIGHT,
  cardIsCurrent,
  cardObjectName,
  portraitObjectName,
  visibleWindow,
} from './portrait-card.mjs'

const BUCKET = 'authors'
const QUALITY = 78
/** The name carries the framing, so a card's content never changes. */
const CACHE_SECONDS = '31536000'

/** The columns a card depends on. */
export const CARD_COLUMNS = 'id, slug, image_url, image_focus_x, image_focus_y, image_zoom, image_card_url'

/** Cut a portrait to its framing and encode it at card size. Never enlarges. */
export async function renderCard(input, author) {
  // Apply the EXIF orientation first: the crop is measured on the upright image.
  const { data, info } = await sharp(Buffer.from(input)).rotate().raw().toBuffer({ resolveWithObject: true })
  return sharp(data, { raw: { width: info.width, height: info.height, channels: info.channels } })
    .extract(visibleWindow(info.width, info.height, author))
    .resize({ width: CARD_WIDTH, height: CARD_HEIGHT, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: QUALITY })
    .toBuffer()
}

/**
 * Bring one author's card into step with their portrait. Returns
 * `{ status: 'current' | 'built' | 'cleared' | 'none', bytes? }`; throws on failure.
 */
export async function syncPortraitCard(supabase, author) {
  const point = async (url) => {
    const { error } = await supabase.from('authors').update({ image_card_url: url }).eq('id', author.id)
    if (error) throw new Error(`image_card_url update failed: ${error.message}`)
  }

  const path = cardObjectName(author)
  if (!path) {
    if (!author.image_card_url) return { status: 'none' }
    await point(null)
    return { status: 'cleared' }
  }
  if (cardIsCurrent(author)) return { status: 'current' }

  const bucket = supabase.storage.from(BUCKET)
  const { data: blob, error: downloadError } = await bucket.download(portraitObjectName(author.image_url))
  if (downloadError) throw new Error(`portrait download failed: ${downloadError.message}`)
  const card = await renderCard(await blob.arrayBuffer(), author)
  const { error: uploadError } = await bucket.upload(path, card, {
    contentType: 'image/webp',
    cacheControl: CACHE_SECONDS,
    upsert: true,
  })
  if (uploadError) throw new Error(`card upload failed: ${uploadError.message}`)
  await point(bucket.getPublicUrl(path).data.publicUrl)
  return { status: 'built', bytes: card.length }
}

/**
 * The admin save's version: never throws. A failed card costs the reader some
 * bytes (the page falls back to the full portrait); it must not fail the save.
 */
export async function syncPortraitCardById(supabase, id) {
  try {
    const { data, error } = await supabase.from('authors').select(CARD_COLUMNS).eq('id', id).single()
    if (error) throw new Error(error.message)
    await syncPortraitCard(supabase, data)
  } catch (err) {
    console.warn('Portrait card not built; the grid will show the full portrait.', err)
  }
}

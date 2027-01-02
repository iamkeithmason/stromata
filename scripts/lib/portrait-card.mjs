/**
 * portrait-card.mjs: the small copy of a portrait that an author grid shows.
 *
 * A grid card draws the portrait 140px wide, but most portraits are zoomed
 * (image_zoom, 2x on average), so the reader's browser downloaded the whole
 * image to show a small window of it. A plain smaller copy would blur at that
 * zoom. So the card copy is cut to the author's framing first, then sized for
 * the grid: what is stored is what is seen.
 *
 * The framing is part of the stored file's name. `portraitForCard` uses a card
 * only when its name matches the author's portrait and framing as they are now,
 * and otherwise falls back to the full portrait. So an edit made anywhere (the
 * admin form, a script, SQL) can leave a card unused, never show a stale crop.
 *
 * Pure, with no image library, so the public page can import it. Making and
 * storing a card is portrait-card-store.mjs.
 */

/** The 200:380 frame LancetArch draws in, at 3x the card's 140px width. */
export const CARD_WIDTH = 420
export const CARD_HEIGHT = 798

const PUBLIC_PREFIX = '/storage/v1/object/public/authors/'
// Raise when the size or encoding changes, so existing cards are rebuilt.
const VERSION = 'v1'

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

/** Framing with LancetArch's defaults and limits. */
function framing(author) {
  return {
    x: clamp(Number(author.image_focus_x ?? 50), 0, 100),
    y: clamp(Number(author.image_focus_y ?? 50), 0, 100),
    zoom: clamp(Number(author.image_zoom ?? 1), 1, 5),
  }
}

/** The portrait's object name in the `authors` bucket, or null if it is not there. */
export function portraitObjectName(imageUrl) {
  const i = imageUrl ? imageUrl.indexOf(PUBLIC_PREFIX) : -1
  return i === -1 ? null : decodeURIComponent(imageUrl.slice(i + PUBLIC_PREFIX.length).split('?')[0])
}

/** Where this author's card belongs in the bucket, or null with no portrait of ours. */
export function cardObjectName(author) {
  const name = portraitObjectName(author.image_url)
  if (!name) return null
  const { x, y, zoom } = framing(author)
  const key = [x, y, zoom].map(n => Math.round(n * 100)).join('-')
  return `cards/${name.replace(/\.[a-z0-9]+$/i, '')}-${key}-${VERSION}.webp`
}

/** True when the stored card was cut from this portrait at this framing. */
export function cardIsCurrent(author) {
  const wanted = cardObjectName(author)
  return wanted !== null && portraitObjectName(author.image_card_url) === wanted
}

/**
 * The image and zoom an author grid should draw. A card is already zoomed, so
 * its zoom is 1; the focal point is unchanged either way.
 */
export function portraitForCard(author) {
  return cardIsCurrent(author)
    ? { imageUrl: author.image_card_url, imageZoom: 1 }
    : { imageUrl: author.image_url ?? null, imageZoom: author.image_zoom ?? null }
}

/**
 * The part of a `width` x `height` image that LancetArch shows at this framing,
 * in whole image pixels. Mirrors its CSS: object-fit cover, object-position at
 * the focal point, then a scale about that same point.
 */
export function visibleWindow(width, height, author) {
  const { x, y, zoom } = framing(author)
  const scale = Math.max(CARD_WIDTH / width, CARD_HEIGHT / height)
  const w = clamp(Math.round(CARD_WIDTH / zoom / scale), 1, width)
  const h = clamp(Math.round(CARD_HEIGHT / zoom / scale), 1, height)
  // Cover and zoom share one focal point, so the slack on each side is split
  // at that point whatever its cause.
  return {
    left: Math.round((width - w) * (x / 100)),
    top: Math.round((height - h) * (y / 100)),
    width: w,
    height: h,
  }
}

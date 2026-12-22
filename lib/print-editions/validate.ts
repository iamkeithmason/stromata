/**
 * Admin input for a print edition (migration 050), checked the same way in the
 * create and save routes and mirrored by the table's CHECK constraints, so a
 * bad value gets a sentence in the form rather than a Postgres error.
 */
export type PrintEditionInput = {
  slug: string
  title: string
  subtitle: string | null
  isbn: string | null
  asin: string
  format: string
  price_label: string | null
  cover_image_path: string | null
  published: boolean
}

export type ItemInput = { text_id?: string | null; collection_id?: string | null }

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function parsePrintEdition(body: Record<string, unknown>): { ok: true; value: PrintEditionInput } | { ok: false; error: string } {
  const slug = str(body.slug)
  const title = str(body.title)
  const asin = str(body.asin).toUpperCase()
  const isbn = str(body.isbn).replace(/[\s-]/g, '')
  const cover = str(body.cover_image_path)
  if (!title || !slug) return { ok: false, error: 'Title and slug are required.' }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: 'The slug is lower-case words joined by hyphens.' }
  if (!/^[A-Z0-9]{10}$/.test(asin)) return { ok: false, error: 'The ASIN is ten letters or digits, as in amazon.co.uk/dp/B0HRQR7VX9.' }
  if (isbn && !/^[0-9]{13}$/.test(isbn)) return { ok: false, error: 'The ISBN is thirteen digits.' }
  if (cover && !/^(\/[^/]|https:\/\/)/.test(cover)) {
    return { ok: false, error: 'The cover is a site path (/print-editions/name.jpg) or an https address.' }
  }
  return {
    ok: true,
    value: {
      slug,
      title,
      subtitle: str(body.subtitle) || null,
      isbn: isbn || null,
      asin,
      format: str(body.format) || 'Paperback',
      price_label: str(body.price_label) || null,
      cover_image_path: cover || null,
      published: body.published === true,
    },
  }
}

/** Exactly one of text or collection per item, and no item twice. */
export function parseItems(raw: unknown): { ok: true; value: ItemInput[] } | { ok: false; error: string } {
  const list = Array.isArray(raw) ? raw : []
  const seen = new Set<string>()
  const out: ItemInput[] = []
  for (const r of list as Record<string, unknown>[]) {
    const text_id = str(r?.text_id) || null
    const collection_id = str(r?.collection_id) || null
    if (Boolean(text_id) === Boolean(collection_id)) return { ok: false, error: 'Each item is a text or a collection.' }
    const key = text_id ? `t:${text_id}` : `c:${collection_id}`
    if (seen.has(key)) return { ok: false, error: 'An item appears twice in this edition.' }
    seen.add(key)
    out.push(text_id ? { text_id } : { collection_id })
  }
  return { ok: true, value: out }
}

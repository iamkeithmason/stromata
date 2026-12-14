import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Every next/link <Link> in public code carries prefetch={false}.
 *
 * In production Next 15 prefetches a statically rendered (ISR) route as soon as
 * a link to it enters the viewport, and for a cached page that prefetch is the
 * whole page payload, text body included. Vercel bills each one as ISR reads
 * per 8 KB. A text page links to several other texts (read next, the author
 * aside, collection neighbours), so one reader opening one text fetched three
 * to six more whole texts they never opened. On 13 Dec 2026 Vercel warned that
 * Stromata had used 75% of its Hobby ISR read allowance (CHANGELOG 2026-12-14).
 * The pages are cached, so a click still loads quickly without the prefetch.
 *
 * /admin is excluded: it is behind a login and renders per request.
 * A source scan, like public-pages-are-cached.test.ts.
 */

const ROOT = path.resolve(__dirname, '..', '..')

function tsxFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) return e.name === 'admin' || e.name === 'node_modules' ? [] : tsxFiles(p)
    return e.name.endsWith('.tsx') ? [p] : []
  })
}

/** Opening <Link tags (next/link) that do not set prefetch={false}. */
export function linksWithPrefetch(src: string): number {
  if (!/from ['"]next\/link['"]/.test(src)) return 0
  const tags = src.match(/<Link\s[^>]*?>/g) ?? []
  return tags.filter(t => !/prefetch=\{false\}/.test(t)).length
}

test('public <Link>s do not prefetch', () => {
  const offenders = [path.join(ROOT, 'app'), path.join(ROOT, 'lib')]
    .flatMap(tsxFiles)
    .filter(f => linksWithPrefetch(fs.readFileSync(f, 'utf8')) > 0)
    .map(f => path.relative(ROOT, f))
  assert.deepEqual(offenders, [], 'add prefetch={false} to these links (see this test\'s header)')
})

test('the scan catches a prefetching link and passes a fixed one', () => {
  const imp = "import Link from 'next/link'\n"
  assert.equal(linksWithPrefetch(imp + '<Link href="/texts/a">A</Link>'), 1)
  assert.equal(linksWithPrefetch(imp + '<Link\n  href="/texts/a"\n  className="x">A</Link>'), 1)
  assert.equal(linksWithPrefetch(imp + '<Link prefetch={false} href="/texts/a">A</Link>'), 0)
})

#!/usr/bin/env node
/**
 * Make the calendar person cards' portraits: fetch each public-domain image
 * named in lib/liturgical/bcp1662/people.json from Wikimedia Commons (its
 * 500px thumbnail, a standard size), crop to 4:5 round the subject, and write
 * a 288x360 WebP to public/people/<key>.webp. The site serves its own copies,
 * so a reader's browser never calls Wikimedia, and the credit under each
 * picture links to the Commons page.
 *
 *   node scripts/bcp/people-portraits.mjs [--cache=/tmp/people/img] [--only=key,key]
 *
 * Meters: none of Stromata's. Commons rate-limits quick runs (HTTP 429), so
 * the script waits and retries, and keeps downloads in --cache for reruns.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1]
const cache = arg('cache') ?? '/tmp/people/img'
const only = arg('only')?.split(',')
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..')
const { people } = JSON.parse(fs.readFileSync(path.join(root, 'lib/liturgical/bcp1662/people.json'), 'utf8'))
const out = path.join(root, 'public/people')
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(cache, { recursive: true })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

let made = 0, failed = []
for (const p of people) {
  if (!p.portrait || (only && !only.includes(p.key))) continue
  const raw = path.join(cache, `${p.key}.orig`)
  if (!fs.existsSync(raw) || fs.statSync(raw).size === 0) {
    let ok = false
    for (let i = 1; i <= 5 && !ok; i++) {
      // thumb.wikimedia.org serves the same thumbnails; upload.wikimedia.org rate-limits shared cloud addresses.
      const res = await fetch(p.portrait.image_url.replace('//upload.', '//thumb.'), { headers: { 'User-Agent': 'StromataBuild/1.0 (https://thestromata.com)' } })
      if (res.ok) { fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer())); ok = true }
      else await sleep(i * 20000)
    }
    if (!ok) { failed.push(p.key); continue }
    await sleep(1500)
  }
  const file = path.join(out, `${p.key.replace(/_/g, '-')}.webp`)
  await sharp(raw).resize(288, 360, { fit: 'cover', position: sharp.strategy.attention }).webp({ quality: 72 }).toFile(file)
  made++
}
console.log(`${made} portraits written to public/people/${failed.length ? `; failed: ${failed.join(', ')}` : ''}`)
if (failed.length) process.exit(1)

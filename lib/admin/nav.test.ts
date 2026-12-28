/**
 * Unit tests for the admin navigation.
 *   npx tsx --test lib/admin/nav.test.ts
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { ADMIN_NAV, activeNav } from './nav'

const ADMIN_DIR = path.join(process.cwd(), 'app', 'admin')

/** Every admin page's route, with [param] segments filled in. */
function adminRoutes(dir = ADMIN_DIR, route = '/admin'): string[] {
  const out = existsSync(path.join(dir, 'page.tsx')) ? [route] : []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...adminRoutes(path.join(dir, e.name), `${route}/${e.name.replace(/^\[.*\]$/, 'x')}`))
  }
  return out
}

test('every admin page except login belongs to a section', () => {
  const orphans = adminRoutes().filter(r => r !== '/admin/login' && !activeNav(r))
  assert.deepEqual(orphans, [])
})

test('every index page is itself in the navigation', () => {
  const listed = new Set(ADMIN_NAV.flatMap(s => [s.href, ...s.items.map(i => i.href)]))
  const missing = adminRoutes().filter(
    r => r !== '/admin/login' && !/\/(new|x|edit)(\/|$)/.test(r) && !listed.has(r)
  )
  assert.deepEqual(missing, [])
})

test('every link in the navigation has a page', () => {
  const routes = new Set(adminRoutes())
  for (const s of ADMIN_NAV) for (const href of [s.href, ...s.items.map(i => i.href)]) assert.ok(routes.has(href), href)
})

test('the most specific page wins', () => {
  assert.equal(activeNav('/admin/review/sections/on-prayer')?.item?.label, 'Sections')
  assert.equal(activeNav('/admin/review/confessions-augustine')?.item?.label, 'Queue')
  assert.equal(activeNav('/admin/texts/123/edit')?.section.id, 'steward')
})

test('overview is active only on /admin itself; login has no navigation', () => {
  assert.equal(activeNav('/admin')?.section.id, 'overview')
  assert.equal(activeNav('/admin/')?.section.id, 'overview')
  assert.equal(activeNav('/admin/login'), null)
  assert.equal(activeNav('/admin/textsandmore'), null)
})

test('isIndex tells a listed page from one opened from it', () => {
  assert.equal(activeNav('/admin/review')?.isIndex, true)
  assert.equal(activeNav('/admin/review/confessions-augustine')?.isIndex, false)
  assert.equal(activeNav('/admin/analytics')?.isIndex, true)
})

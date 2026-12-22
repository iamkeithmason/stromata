'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ADMIN_NAV, activeNav } from '@/lib/admin/nav'

/**
 * The admin's primary navigation: the sections, then the open section's pages.
 * Shown on every admin page but login. On a phone the second row appears only
 * on the listed pages themselves, so an editing screen keeps its height for the
 * work. prefetch is off because every admin page is dynamic: prefetching would
 * bill a function call per link for nothing.
 */
export default function AdminNav() {
  const active = activeNav(usePathname())
  if (!active) return null
  const { section: current, item, isIndex } = active

  return (
    <>
      <nav aria-label="Admin" className="bg-stone-800 border-t border-stone-700">
        <ul className="max-w-3xl mx-auto px-1 sm:px-5 flex">
          {ADMIN_NAV.map(section => {
            const isCurrent = section.id === current.id
            return (
              <li key={section.id} className="flex-1 sm:flex-none">
                <Link
                  href={section.href}
                  prefetch={false}
                  aria-current={isCurrent ? (isIndex && !section.items.length ? 'page' : 'true') : undefined}
                  className={`min-h-11 flex items-center justify-center px-1 sm:px-3 text-sm border-b-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white ${
                    isCurrent
                      ? 'border-white text-white font-medium'
                      : 'border-transparent text-stone-300 hover:text-white'
                  }`}
                >
                  {section.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {current.items.length > 0 && (
        <nav
          aria-label={current.label}
          className={`bg-white border-b border-stone-200 ${isIndex ? '' : 'hidden sm:block'}`}
        >
          <ul className="max-w-3xl mx-auto px-2 sm:px-5 flex flex-wrap">
            {current.items.map(i => {
              const isCurrent = i.href === item?.href
              return (
                <li key={i.href}>
                  <Link
                    href={i.href}
                    prefetch={false}
                    aria-current={isCurrent ? (isIndex ? 'page' : 'true') : undefined}
                    className={`min-h-11 flex items-center px-2 sm:px-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-stone-800 ${
                      isCurrent
                        ? 'text-stone-900 font-medium underline underline-offset-8 decoration-2'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {i.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}
    </>
  )
}

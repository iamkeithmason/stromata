'use client'

import { parseAlternateNames } from '@/lib/authors/names'

/**
 * Other names an author is known by, shared by the new and edit forms. Names
 * Wikipedia redirects from are offered as buttons, never filled in: some are
 * topics or misspellings, and whatever is saved shows on the author page.
 */
export function AlternateNamesField({
  value,
  suggestions,
  onChange,
}: {
  value: string
  suggestions: string[]
  onChange: (value: string) => void
}) {
  const current = parseAlternateNames(value)
  const offered = suggestions.filter(s => parseAlternateNames([...current, s]).length > current.length)
  return (
    <div>
      <label htmlFor="alternate-names" className="block text-sm font-medium text-stone-700 mb-1">
        Also known as <span className="text-stone-400 font-normal">(optional, separated by commas)</span>
      </label>
      <input
        id="alternate-names"
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder="e.g. John Huss, John Hus"
        className="w-full px-3 py-2 border border-stone-300 rounded text-stone-800 focus:outline-none focus:ring-2 focus:ring-stone-400 bg-white"
      />
      <p className="mt-1 text-xs text-stone-500">
        Shown on the author page and matched by search. Leave out &ldquo;Saint&rdquo; and spellings that differ only in accents.
      </p>
      {offered.length > 0 && (
        <div className="mt-2">
          <p className="text-xs text-stone-500 mb-1">Wikipedia also uses these. Tap one to add it.</p>
          <div className="flex flex-wrap gap-2">
            {offered.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => onChange([...current, s].join(', '))}
                className="min-h-[44px] px-3 text-sm border border-stone-300 rounded bg-white hover:bg-stone-50 transition-colors"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

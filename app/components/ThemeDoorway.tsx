import { ornamentUrl } from '@/lib/genres/ornaments'

/**
 * A lancet doorway for one of the five rooms of /themes, with a woodcut from the
 * cover ornaments standing in it. The outline is LancetArch's, cropped tight.
 * Decorative: the room's name is always beside it in text.
 */
const ROOM_ORNAMENT: Record<string, string> = {
  'The Interior Life': 'Prayer',        // a candle
  'The Christian Life': 'Rule',         // a beehive
  Doctrine: 'Treatise',                 // an open book
  'The Church': 'Apology',              // a tower
  'Moral & Ethical': 'Confession',      // a heart
}

export function ThemeDoorway({ cluster }: { cluster: string }) {
  const ornament = ornamentUrl(ROOM_ORNAMENT[cluster])
  return (
    <span aria-hidden="true" className="relative block mx-auto" style={{ width: '100%', maxWidth: 108, aspectRatio: '152 / 232' }}>
      <svg viewBox="24 69 152 232" className="absolute inset-0 w-full h-full">
        <path d="M25 300 L25 200 A150 150 0 0 1 100 70 A150 150 0 0 1 175 200 L175 300 Z" fill="var(--vellum)" stroke="var(--gold)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d="M35 300 L35 200 A140 140 0 0 1 100 84 A140 140 0 0 1 165 200 L165 300" fill="none" stroke="var(--gold)" strokeWidth="1" opacity="0.65" vectorEffect="non-scaling-stroke" />
      </svg>
      {ornament && (
        <span
          className="absolute"
          style={{
            left: '24%', right: '24%', bottom: '10%', aspectRatio: '1',
            backgroundColor: 'var(--gold-ink)',
            WebkitMaskImage: `url(${ornament})`, maskImage: `url(${ornament})`,
            WebkitMaskSize: 'contain', maskSize: 'contain',
            WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center bottom', maskPosition: 'center bottom',
          }}
        />
      )}
    </span>
  )
}

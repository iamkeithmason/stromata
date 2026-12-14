import Link from 'next/link'

export function Wordmark({ size = 18 }: { size?: number }) {
  return (
    <Link prefetch={false}
      href="/"
      style={{
        fontFamily: 'var(--serif-display)',
        fontSize: size,
        letterSpacing: '0.32em',
        color: 'var(--ink)',
        textDecoration: 'none',
        whiteSpace: 'nowrap',
        // A 44px tap target (mobile-first rule); the padding grows the hit area, not the type.
        display: 'inline-block',
        paddingBlock: 12,
      }}
    >
      STROMATA
    </Link>
  )
}

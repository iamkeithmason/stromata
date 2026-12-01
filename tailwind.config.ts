import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Junicode"', '"EB Garamond"', 'Georgia', 'serif'],
        display: ['"IM Fell English"', '"Junicode"', 'Georgia', 'serif'],
      },
      // `transition`, `transition-opacity` and friends take the state-change
      // motion token instead of Tailwind's own 150ms curve, so the ~1,300
      // elements using them sit on the design system (design guardrails,
      // 1 Dec 2026). Name another purpose with an arbitrary value, e.g.
      // `duration-[var(--dur-press)]`; `duration-150`/`ease-out` fail
      // scripts/check-motion.mjs.
      transitionDuration: { DEFAULT: 'var(--dur-state)' },
      transitionTimingFunction: { DEFAULT: 'var(--ease-state)' },
    },
  },
  // Every `hover:` and `group-hover:` applies only with a pointer that can
  // hover. Without it a tap on a phone left the tapped theme pill at 70%
  // opacity until the next tap elsewhere (design guardrails, 1 Dec 2026).
  future: { hoverOnlyWhenSupported: true },
  // An import, not require(): newer Node loads this .ts file as an ES module,
  // where require is undefined and `next dev` crashed compiling CSS (25 Nov 2026).
  plugins: [typography],
}

export default config

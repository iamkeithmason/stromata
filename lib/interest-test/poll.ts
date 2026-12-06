/**
 * The return poll: one question at the end of each text, "What would bring you back most
 * often?", one answer per return lever. Runs in the same window as the interest-test
 * buttons (see ./window.ts). One vote per visitor, kept in localStorage.
 */
export const RETURN_POLL_ANSWERS = [
  { value: 'next-text', label: 'More suggestions for what to read next' },
  { value: 'saving', label: 'Saving texts and making lists' },
  { value: 'new-texts', label: 'Hearing when new texts are added' },
  { value: 'reading-plan', label: 'A reading plan or a daily rhythm' },
  { value: 'scripture-index', label: 'A Scripture index across the library' },
] as const

export type ReturnPollAnswer = (typeof RETURN_POLL_ANSWERS)[number]['value']

/** Fisher–Yates with an injectable random source, so the order can't bias the vote. */
export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

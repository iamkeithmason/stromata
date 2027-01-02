/**
 * Serial tests: a long work published one part at a time, where the end of a part asks
 * whether the reader wants the next (card "Okeley serial test"). Each serial has its own Kit
 * form, so its readers never join the "New texts by email" list by signing up here.
 *
 * While `formAction` is null the page shows the ordinary signup instead, so the code can
 * ship before the form exists. Set it from Kit: Grow → Landing Pages & Forms → the form →
 * Embed → HTML, the `action` of the <form>. It is public, not a secret.
 */
export type Serial = {
  /** Slug of the text whose end carries the box. */
  textSlug: string
  /** The Kit form's public action URL, or null until it has been created. */
  formAction: string | null
  heading: string
  pitch: string
  button: string
  /** What the separate list is for, in the small print. */
  listNote: string
}

export const SERIALS: readonly Serial[] = [
  {
    textSlug: 'eben-ezer-part-one-okeley',
    formAction: 'https://app.kit.com/forms/10433864/subscriptions',
    heading: 'What happened next?',
    pitch:
      'This is the first of six parts. Part two will follow in March if enough readers ask for it. Leave your email and we’ll tell you either way.',
    button: 'Tell me about part two',
    listNote: 'This list is only for Okeley’s story.',
  },
]

export function serialForText(slug: string, serials: readonly Serial[] = SERIALS): Serial | null {
  return serials.find(s => s.textSlug === slug) ?? null
}

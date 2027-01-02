import armenian from './against-the-paulicians.armenian.json'
import type { AiTranslation } from './types'

/**
 * John of Odzun, Against the Paulicians: one text, no collection (Keith's choice, 2 Jan 2027).
 *
 * The Armenian is Aucher's (Venice, 1833), transcribed from the scan with its abbreviations written
 * out. Long paragraphs are divided at the same places in both languages, so each pair stays short
 * enough to compare.
 */
export const AGAINST_THE_PAULICIANS: AiTranslation = {
  collectionSlug: null,
  work: 'Against the Paulicians',
  model: 'Claude',
  language: 'Armenian',
  lang: 'xcl',
  edition: 'J. B. Aucher’s 1833 Armenian edition',
  scan: 'https://archive.org/details/OdzunSermonesDuoArm',
  texts: {
    'against-the-paulicians-john-of-odzun': {
      id: 'whole',
      original: armenian,
      scanPage: 'https://archive.org/details/OdzunSermonesDuoArm/page/n90/mode/1up',
    },
  },
  books: [],
}

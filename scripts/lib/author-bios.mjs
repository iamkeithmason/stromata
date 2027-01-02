// Author bios: which ones still need an editor, what a usable bio is, and the
// prompt that drafts one.
//
// One definition shared by the drafting script (generate-review-drafts.mjs
// --authors), the admin queue at /admin/review/authors and its API route, so
// they cannot disagree about who is waiting or what may go live.
//
// Backlog: "Author bio review in the mobile queue" (STR-202).

import { findBannedPhrases } from './note-prompt.mjs'

export const BIO_MIN_WORDS = 120
export const BIO_MAX_WORDS = 220
/** Hard limit on what the route accepts; the word range above is advice. */
export const BIO_MAX_CHARS = 4000
/** A run of this many words shared with the Wikipedia text is copying, not coincidence. */
export const SHARED_RUN_WORDS = 9

const collapse = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
export const sameBio = (a, b) => collapse(a) === collapse(b)
export const wordCount = (s) => (collapse(s) ? collapse(s).split(' ').length : 0)
export const cleanBio = (s) => (s ?? '').replace(/\r\n/g, '\n').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim()

export const isWikipediaSource = (source) => /^wikipedia\b/i.test(collapse(source))

/** True while the public page shows no bio, a raw Wikipedia bio, or one with no recorded source. */
export function bioNeedsWork({ bio, bio_source }) {
  return !collapse(bio) || !collapse(bio_source) || isWikipediaSource(bio_source)
}

/**
 * Where an author sits in the queue: 'pending', 'held', 'approved', or null when
 * there is nothing to review. The live fields decide first, so an approval whose
 * second write failed, or a Wikipedia bio re-fetched later, comes back as pending.
 */
export function bioLane(author, review) {
  if (review?.state === 'held') return 'held'
  if (bioNeedsWork(author)) return 'pending'
  if (!review) return null
  if (review.state === 'approved' || !collapse(review.draft) || sameBio(review.draft, author.bio)) return 'approved'
  return 'pending'
}

/** What the editor opens with: the live bio once approved, otherwise the draft. */
export function bioToEdit(author, review) {
  return (bioLane(author, review) === 'approved' ? author.bio : review?.draft) ?? ''
}

/** Reasons a bio may not go live. */
export function approvalProblems(text) {
  const bio = cleanBio(text)
  if (!bio) return ['Write a bio first.']
  return bio.length > BIO_MAX_CHARS ? [`The bio is ${bio.length} characters; at most ${BIO_MAX_CHARS}.`] : []
}

/**
 * Advice shown beside the editor; never a block, the editor decides. An unchanged
 * "Wikipedia" bio is advice too, because some of those labels are wrong: on 2 Jan
 * 2027 Augustine, Comenius, Jewel and Hooper had bios rewritten by hand whose
 * source line was never updated, and approving them as they stand corrects it.
 *
 * @param {string | null | undefined} text
 * @param {{ bio?: string | null, bio_source?: string | null } | null} [author]
 */
export function bioWarnings(text, author = null) {
  const bio = cleanBio(text)
  if (!bio) return []
  const out = []
  const n = wordCount(bio)
  if (n < BIO_MIN_WORDS) out.push(`Short: ${n} words (the house length is ${BIO_MIN_WORDS} to ${BIO_MAX_WORDS}).`)
  if (n > BIO_MAX_WORDS) out.push(`Long: ${n} words (the house length is ${BIO_MIN_WORDS} to ${BIO_MAX_WORDS}).`)
  if (/—/.test(bio)) out.push('Contains an em dash.')
  if (isWikipediaSource(author?.bio_source) && sameBio(bio, author.bio)) {
    out.push('Unchanged, and on file as Wikipedia\u2019s. Approve it only if an editor wrote it.')
  }
  // The author page's search description takes the first sentence, ending it at
  // the first full stop, so "c. 1320" or "J. H." up front cuts it short.
  const first = bio.match(/^[^.!?]+[.!?]/)?.[0] ?? ''
  if (wordCount(first) < 6) out.push('An abbreviation near the start would cut the search description short.')
  return out
}

/** Longest run of consecutive words two texts share, ignoring case and punctuation. */
export function longestSharedRun(a, b) {
  const words = (s) => collapse(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean)
  const x = words(a)
  const y = words(b)
  let best = { length: 0, end: 0 }
  let prev = new Array(y.length + 1).fill(0)
  for (let i = 1; i <= x.length; i++) {
    const row = new Array(y.length + 1).fill(0)
    for (let j = 1; j <= y.length; j++) {
      if (x[i - 1] === y[j - 1]) {
        row[j] = prev[j - 1] + 1
        if (row[j] > best.length) best = { length: row[j], end: i }
      }
    }
    prev = row
  }
  return { length: best.length, text: x.slice(best.end - best.length, best.end).join(' ') }
}

/** Reasons a generated draft is not good enough to put in front of Keith. */
export function draftProblems(text, author) {
  const bio = cleanBio(text)
  const problems = [...approvalProblems(bio), ...bioWarnings(bio, author)]
  if (!bio) return problems
  for (const label of findBannedPhrases(bio)) {
    if (!/em dash/.test(label)) problems.push(`Stock phrase (${label}).`)
  }
  if (!/[.!?]["'”’)*]*$/.test(bio)) problems.push('Ends mid-sentence.')
  if (isWikipediaSource(author?.bio_source)) {
    const run = longestSharedRun(bio, author.bio)
    if (run.length >= SHARED_RUN_WORDS) problems.push(`Copies Wikipedia: "${run.text}".`)
  }
  return problems
}

/** "Editorial, 2027-01-02": the day in London, where the editor is. */
export const editorialSource = (now = new Date()) =>
  `Editorial, ${new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now)}`

// ── Drafting ─────────────────────────────────────────────────────────────────

export const AUTHOR_BIO_PROMPT = `You are writing the short biography at the top of an author's page on The Stromata, a reading-room library of public-domain Christian texts. Readers arrive cold from a search engine. Tell them who this person was and why their writing is worth opening, as a well-read librarian would.

LENGTH AND SHAPE
- One paragraph, 150 to 200 words, British spelling. Return only the biography.
- Open with who the person was and what they did. No birth and death years (the page prints them above the bio) and no abbreviations with full stops ("c.", "St.", initials) in the first sentence.
- After that, one or two concrete things: an event, a quarrel, a habit of mind, what a named work actually argues. Specific beats grand.
- Mention at least one of the works listed, if it is characteristic. Never say or imply that the library holds a work that is not listed.

ACCURACY
- State only what you are sure of. Where scholars disagree or the record is thin, say so plainly in a few words. Leave out a doubtful detail.
- The cached text is a source of facts, not of wording. It comes from Wikipedia: never reuse its phrases.
- The library files every author under one tradition. If that label would mislead a reader or sits in real tension with the life, say so in the last sentence, as in the first example. If it is unremarkable, do not mention it.
- If the entry is not one person (an anonymous writer, a council, several authors), say what is and is not known about who wrote, and describe the circle or occasion the writing came from.

VOICE
- Neutral between churches. Describe what people believed; do not praise them for it, and do not call anyone "one of the greatest", "profound", "luminous" or "beloved".
- No closing sentence about an enduring legacy. No "X rather than Y", no "would later shape".
- No em dashes. Use a comma, a colon, brackets or a full stop.

TWO EXAMPLES OF THE HOUSE VOICE

Wycliffe was an Oxford philosopher and theologian who became, in the last decade of his life, one of the most disruptive voices in the late medieval church, though he died in his own bed, a parish priest in Lutterworth. His academic work on logic and metaphysics gave way to increasingly radical arguments: that ecclesiastical authority derived from grace rather than office, that temporal lordship was forfeit in those who abused it, and that scripture, in the vernacular, was the standard by which all church teaching should be judged. He did not leave the church he criticised; he remained a priest within it, and his framework remained broadly orthodox even where his conclusions were not. His followers translated the Bible into English and spread his ideas widely enough that the Council of Constance condemned him posthumously and ordered his bones exhumed. He is labelled here as Roman Catholic, the most historically accurate description, though his work sits in unmistakable tension with that tradition's institutional claims.

John of Antioch, named Chrysostom ("golden-mouthed") by later admirers, was among the most gifted preachers the ancient church produced. Formed in the ascetic communities outside Antioch before returning to serve as a priest, he spent over a decade preaching his way through the scriptures with a practical urgency that has rarely been matched. His homilies on Matthew, John, and the Pauline letters are exegetical in method but pastoral in intent: he read the text carefully in order to press it directly on the conscience of his congregation. Appointed Archbishop of Constantinople in 398, he found himself at the centre of imperial politics and ecclesiastical rivalry, and his sharp-tongued criticism of the powerful (clergy and court alike) eventually secured his exile and death.`

/** Works named in the prompt: enough to choose from, without listing all 208 of Augustine's. */
const MAX_WORKS = 25

/** The user message: the facts on file, the works, the cached text, and what was wrong with the last try. */
export function promptFor(author, works, previousProblems = []) {
  const years = [author.birth_year, author.death_year].some((y) => y != null)
    ? `${author.birth_year ?? 'unknown'} to ${author.death_year ?? 'unknown'}`
    : 'not recorded'
  const lines = [
    `Author: ${author.name}`,
    `Born and died (as recorded, may be approximate): ${years}`,
    `Filed under tradition: ${author.tradition ?? 'none'}`,
    `Era: ${author.era ?? 'none'}`,
    '',
    'Works in the library:',
    ...works.slice(0, MAX_WORKS).map((w) => `- ${w.title}${w.about ? `: ${collapse(w.about).slice(0, 200)}` : ''}`),
  ]
  if (works.length > MAX_WORKS) lines.push(`- and ${works.length - MAX_WORKS} more`)
  lines.push('', collapse(author.bio)
    ? `Current bio (${collapse(author.bio_source) || 'source not recorded'}):\n${author.bio.trim()}`
    : 'Current bio: none')
  if (previousProblems.length) {
    lines.push('', 'Your last draft was rejected. Write a fresh one without these problems:', ...previousProblems.map((p) => `- ${p}`))
  }
  return lines.join('\n')
}

/**
 * Who to draft for: authors with a published text, most first. `force` redrafts pending and held
 * authors; an approved bio is only ever redrafted by naming its slug.
 */
export function selectBioTargets(authors, { force = false, slug = null } = {}) {
  return authors
    .filter((a) => a.texts > 0 && (!slug || a.slug === slug))
    .filter((a) => {
      const lane = bioLane(a, a.review)
      if (force && slug) return true
      if (lane !== 'pending' && !(force && lane === 'held')) return false
      return force || !collapse(a.review?.draft)
    })
    .sort((a, b) => b.texts - a.texts || a.name.localeCompare(b.name))
}

/**
 * Published texts per author id, or null when a page of the read fails. Counted
 * here because asking the database for a count inside the authors query ran past
 * its 8 s limit when the database was busy. Paged: the API returns 1,000 rows at
 * most, and there were 756 published texts on 2 Jan 2027.
 */
export async function publishedTextCounts(supabase) {
  const PAGE = 1000
  const counts = new Map()
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('texts')
      .select('author_id')
      .eq('published', true)
      .order('id')
      .range(from, from + PAGE - 1)
    if (error) return null
    for (const { author_id } of data ?? []) counts.set(author_id, (counts.get(author_id) ?? 0) + 1)
    if ((data ?? []).length < PAGE) return counts
  }
}

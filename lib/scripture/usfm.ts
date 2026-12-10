/**
 * USFM → OSIS-keyed verse data. The pure half of scripts/build-rv-data.ts, kept
 * here so it is unit-tested against real lines from the eBible.org Revised
 * Version files. Build-time only: nothing on the site imports it.
 */

export interface RvData {
  /** Verse text by OSIS id. Poetry lines within a verse are joined with "\n". */
  verses: Record<string, string>
  /** Verses that open a paragraph (prose) or a stanza (poetry). */
  paras: string[]
  /** Verses set as verse lines rather than prose. */
  poetry: string[]
  /** Unnumbered psalm titles, keyed "Ps.3". */
  titles: Record<string, string>
}

/** eBible USFM book codes → the OSIS ids lib/scripture's parser emits. */
export const USFM_TO_OSIS: Record<string, string> = {
  GEN: 'Gen', EXO: 'Exod', LEV: 'Lev', NUM: 'Num', DEU: 'Deut', JOS: 'Josh', JDG: 'Judg', RUT: 'Ruth',
  '1SA': '1Sam', '2SA': '2Sam', '1KI': '1Kgs', '2KI': '2Kgs', '1CH': '1Chr', '2CH': '2Chr',
  EZR: 'Ezra', NEH: 'Neh', EST: 'Esth', JOB: 'Job', PSA: 'Ps', PRO: 'Prov', ECC: 'Eccl', SNG: 'Song',
  ISA: 'Isa', JER: 'Jer', LAM: 'Lam', EZK: 'Ezek', DAN: 'Dan', HOS: 'Hos', JOL: 'Joel', AMO: 'Amos',
  OBA: 'Obad', JON: 'Jonah', MIC: 'Mic', NAM: 'Nah', HAB: 'Hab', ZEP: 'Zeph', HAG: 'Hag', ZEC: 'Zech',
  MAL: 'Mal',
  TOB: 'Tob', JDT: 'Jdt', ESG: 'GkEsth', WIS: 'Wis', SIR: 'Sir', BAR: 'Bar', S3Y: 'SgThree',
  SUS: 'Sus', BEL: 'Bel', '1MA': '1Macc', '2MA': '2Macc', '1ES': '1Esd', MAN: 'PrMan', '2ES': '2Esd',
  MAT: 'Matt', MRK: 'Mark', LUK: 'Luke', JHN: 'John', ACT: 'Acts', ROM: 'Rom', '1CO': '1Cor',
  '2CO': '2Cor', GAL: 'Gal', EPH: 'Eph', PHP: 'Phil', COL: 'Col', '1TH': '1Thess', '2TH': '2Thess',
  '1TI': '1Tim', '2TI': '2Tim', TIT: 'Titus', PHM: 'Phlm', HEB: 'Heb', JAS: 'Jas', '1PE': '1Pet',
  '2PE': '2Pet', '1JN': '1John', '2JN': '2John', '3JN': '3John', JUD: 'Jude', REV: 'Rev',
}

/** Strip character markup from a run of USFM text, leaving the words. */
export function usfmInline(s: string): string {
  return s
    .replace(/\\f\s.*?\\f\*/g, '') // translators' margin notes
    .replace(/\\x\s.*?\\x\*/g, '') // cross references
    .replace(/\\\+?w\s+([^|\\]*?)(?:\|[^\\]*)?\\\+?w\*/g, '$1') // \w word|strong="…"\w*
    .replace(/\\\+?[a-z]+[0-9]?\*?/g, '') // any remaining character marker (\add, \qs, \nd …)
    .replace(/\s+/g, ' ')
    .trim()
}

const PARA = new Set(['p', 'm', 'pi', 'pi1', 'pi2', 'pc', 'b', 'mi', 'li', 'li1', 'li2', 'ip'])
const POETRY = /^q\d?$|^qm\d?$/

/** Parse one book's USFM into verses, paragraph and poetry starts, and psalm titles. */
export function parseUsfmBook(src: string, osisBook: string): RvData {
  const out: RvData = { verses: {}, paras: [], poetry: [], titles: {} }
  let chapter = 0
  let current: string | null = null
  let pendingPara = false
  let inPoetry = false
  let lineStart = false // the next text begins a new poetry line

  const append = (text: string) => {
    if (!current || !text) return
    const prev = out.verses[current] ?? ''
    out.verses[current] = prev ? `${prev}${lineStart && inPoetry ? '\n' : ' '}${text}` : text
    lineStart = false
  }

  const startVerse = (n: string) => {
    current = `${osisBook}.${chapter}.${n}`
    out.verses[current] = ''
    if (pendingPara) out.paras.push(current)
    if (inPoetry) out.poetry.push(current)
    pendingPara = false
    lineStart = false
  }

  for (const rawLine of src.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) continue
    const m = line.match(/^\\([a-z]+\d?)\b\s*(.*)$/)
    if (!m) {
      append(usfmInline(line))
      continue
    }
    const [, tag, rest] = m
    if (tag === 'c') {
      chapter = parseInt(rest, 10)
      current = null
      pendingPara = true
      continue
    }
    if (tag === 'd') {
      out.titles[`${osisBook}.${chapter}`] = usfmInline(rest)
      continue
    }
    if (PARA.has(tag)) {
      inPoetry = false
      pendingPara = true
    } else if (POETRY.test(tag)) {
      if (!inPoetry) pendingPara = true
      inPoetry = true
      lineStart = true
      if (current && !out.poetry.includes(current)) out.poetry.push(current)
    } else if (tag === 'nb') {
      pendingPara = false
    } else if (tag !== 'v') {
      // headings, titles, intros, \toc, \id …: not verse text
      continue
    }

    // The rest of the line may hold one or more \v markers.
    const body = tag === 'v' ? `\\v ${rest}` : rest
    const parts = body.split(/\\v\s+/)
    if (parts[0]) append(usfmInline(parts[0]))
    for (const part of parts.slice(1)) {
      const vm = part.match(/^(\d+)[a-z]?(?:-\d+)?\s*([\s\S]*)$/)
      if (!vm) continue
      startVerse(vm[1])
      append(usfmInline(vm[2]))
    }
    if (tag === 'b') pendingPara = true
  }

  // Drop verses left empty (a stray marker), and keep paras/poetry in step.
  for (const k of Object.keys(out.verses)) if (!out.verses[k]) delete out.verses[k]
  out.paras = out.paras.filter(k => k in out.verses)
  out.poetry = [...new Set(out.poetry)].filter(k => k in out.verses)
  return out
}

/**
 * The RV prints the Letter of Jeremiah as Baruch 6; the reference parser, like
 * most modern editions, gives it its own book (EpJer), so "Baruch 6" never
 * parses. Re-key Bar.6.n as EpJer.1.n so citations of either form find it.
 */
export function splitLetterOfJeremiah(book: RvData): RvData {
  const rekey = (k: string) => (k.startsWith('Bar.6.') ? `EpJer.1.${k.slice(6)}` : k)
  return {
    verses: Object.fromEntries(Object.entries(book.verses).map(([k, v]) => [rekey(k), v])),
    paras: book.paras.map(rekey),
    poetry: book.poetry.map(rekey),
    titles: book.titles,
  }
}

/**
 * Notes in a markdown body: the pure half of the admin editor's "Insert editor's note" button and
 * of the save-time check (card "Reader footnotes: show translators' notes on text pages").
 *
 * A note is a markdown footnote: `[^label]` in the text and a `[^label]: …` definition line.
 * Translators' notes carry numeric labels (the import writes them); notes Keith adds carry an `ed`
 * prefix, so the reader labels them "Editor's note" and they are never mistaken for the
 * translator's (lib/markdown/rehype-notes.ts).
 */

const DEF = /^\[\^([^\]\s]+)\]:/gm
const REF = /\[\^([^\]\s]+)\](?!:)/g

export type NoteProblems = {
  /** Referenced in the text but never defined: the reader would show a bare "[^x]". */
  undefinedRefs: string[]
  /** Defined but never referenced: the note would never be shown. */
  unusedDefs: string[]
  /** Defined twice: only one definition can be shown. */
  duplicateDefs: string[]
  /** Defined with nothing after the colon (an inserted note never filled in). */
  emptyDefs: string[]
}

export function noteProblems(body: string): NoteProblems {
  const defs: string[] = [...body.matchAll(DEF)].map(m => m[1].toLowerCase())
  const refs = new Set([...body.matchAll(REF)].map(m => m[1].toLowerCase()))
  const defSet = new Set(defs)
  const duplicateDefs = [...new Set(defs.filter((d, i) => defs.indexOf(d) !== i))]
  const emptyDefs = [...body.matchAll(/^\[\^([^\]\s]+)\]:[ \t]*$(?!\n[ \t]{2,}\S)/gm)].map(m => m[1].toLowerCase())
  return {
    emptyDefs,
    undefinedRefs: [...refs].filter(r => !defSet.has(r)),
    unusedDefs: [...defSet].filter(d => !refs.has(d)),
    duplicateDefs,
  }
}

/** One sentence for the editor and the save route, or null when every marker has one definition. */
export function noteProblemMessage(body: string): string | null {
  const p = noteProblems(body)
  const parts: string[] = []
  const list = (xs: string[]) => xs.map(x => `[^${x}]`).join(', ')
  if (p.undefinedRefs.length) parts.push(`no definition for ${list(p.undefinedRefs)}`)
  if (p.unusedDefs.length) parts.push(`no marker in the text for ${list(p.unusedDefs)}`)
  if (p.emptyDefs.length) parts.push(`nothing written for ${list(p.emptyDefs)}`)
  if (p.duplicateDefs.length) parts.push(`more than one definition for ${list(p.duplicateDefs)}`)
  return parts.length ? `Notes: ${parts.join('; ')}.` : null
}

/** The next free editor's-note label: ed1, ed2, … (one past the highest in use). */
export function nextEditorLabel(body: string): string {
  let max = 0
  for (const m of body.matchAll(/\[\^ed(\d+)\]/gi)) max = Math.max(max, Number(m[1]))
  return `ed${max + 1}`
}

/**
 * Insert an editor's note marker at `cursor` and an empty definition at the end of the body
 * (after any existing definitions, which sit at the end). Returns the new body and where the
 * cursor should go: the end of the new definition line, ready to type the note.
 */
export function insertEditorNote(body: string, cursor: number): { body: string; cursor: number; label: string } {
  const label = nextEditorLabel(body)
  const at = Math.max(0, Math.min(cursor, body.length))
  const withRef = `${body.slice(0, at)}[^${label}]${body.slice(at)}`
  const trimmed = withRef.replace(/\s+$/, '')
  const endsWithDef = /(^|\n)\[\^[^\]\s]+\]:[^\n]*$/.test(trimmed)
  const def = `[^${label}]: `
  const out = `${trimmed}${endsWithDef ? '\n' : '\n\n'}${def}`
  return { body: out, cursor: out.length, label }
}
